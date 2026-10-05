"use server";

import { revalidatePath } from "next/cache";

import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";
import { tipoCambioVigente } from "@/lib/tipo-cambio";
import { GRUPOS_GASTO } from "@/lib/grupos-gasto";

/**
 * Lo que se toca desde el detalle de una venta: cuotas cobradas, el archivo
 * del comprobante y las preguntas pendientes al campo.
 *
 * Nada de esto cambia importes. Los números de la liquidación salen del papel
 * y se cargan una vez; lo que el Administrador va completando después es lo
 * que el papel no dice: si se cobró, dónde está guardado, qué contestó el
 * campo.
 */

export type Resultado = { ok: true } | { error: string };

const SIN_PERMISO = "No tenés permiso para modificar ventas.";

async function guardia() {
  const { rol } = await sesionActual();
  if (!puedeEscribir(rol)) return null;
  return await crearClienteServidor();
}

const listo = (): Resultado => {
  revalidatePath("/", "layout");
  return { ok: true };
};

export type NuevaOperacion = {
  tipo: "venta" | "compra";
  fecha: string;
  categoria: string;
  cabezas: number;
  kilos: number;
  /** En la moneda de `moneda`: lo que dice el papel. */
  precioPorKg: number;
  moneda: "ARS" | "USD";
  /** Comprador si es venta, vendedor si es compra. */
  contraparte: string;
  comprobante?: string;
};

/**
 * Carga una compra o una venta de hacienda.
 *
 * Es un movimiento de plata Y de animales a la vez: la fila queda en ventas o
 * compras, y el stock la toma sola (último conteo + compras − ventas), así que
 * no hace falta cargar además un movimiento de hacienda. Cargarlo dos veces
 * sería contar el mismo animal dos veces.
 *
 * El importe se guarda en la moneda en que se escribió, con el dólar del día
 * sellado: los dólares salen de ahí y no del cambio de mañana.
 */
export async function guardarOperacion(
  op: NuevaOperacion,
): Promise<Resultado> {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  if (!op.fecha) return { error: "Falta la fecha." };
  if (!Number.isInteger(op.cabezas) || op.cabezas <= 0)
    return { error: "Las cabezas tienen que ser un número entero mayor a cero." };
  if (!(op.kilos >= 0)) return { error: "Los kilos no pueden ser negativos." };
  if (!(op.precioPorKg >= 0))
    return { error: "El precio no puede ser negativo." };

  const { data: categoria } = await supabase
    .from("categorias_hacienda")
    .select("id")
    .eq("nombre", op.categoria)
    .is("deleted_at", null)
    .maybeSingle();
  if (!categoria) return { error: `No existe la categoría “${op.categoria}”.` };

  const cotizacion = await tipoCambioVigente(supabase);
  if (op.moneda === "ARS" && !cotizacion)
    return {
      error:
        "No hay cotización del dólar cargada: sin ella el importe en pesos no se puede convertir. Traela desde Ajustes.",
    };

  const fila = {
    fecha: op.fecha,
    categoria_id: categoria.id,
    cantidad: op.cabezas,
    peso: op.kilos,
    precio_por_kg: op.precioPorKg,
    total: Math.round(op.kilos * op.precioPorKg * 100) / 100,
    comprobante: op.comprobante?.trim() || null,
    moneda_original: op.moneda,
    tipo_cambio_snapshot: cotizacion?.valor ?? null,
    fuente_conversion: cotizacion?.fuente ?? null,
  };

  const { error } =
    op.tipo === "venta"
      ? await supabase.from("ventas").insert({
          ...fila,
          comprador: op.contraparte.trim() || null,
          comision: 0,
        })
      : await supabase.from("compras").insert({
          ...fila,
          vendedor: op.contraparte.trim() || null,
        });

  if (error) return { error: error.message };
  return listo();
}

/**
 * Carga un egreso: fecha, grupo, concepto y monto.
 *
 * Se elige un grupo corto (lib/grupos-gasto) y se guarda con el rubro
 * principal de ese grupo; el concepto dice el detalle. Fijo o variable, y si
 * es del negocio o un retiro, los pone el rubro: no se le pregunta a quien
 * carga.
 */
export async function guardarGasto(g: {
  fecha: string;
  grupo: string;
  concepto: string;
  monto: number;
  moneda: "ARS" | "USD";
}): Promise<Resultado> {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };
  if (!g.fecha) return { error: "Falta la fecha." };
  if (!(g.monto > 0)) return { error: "El monto tiene que ser mayor a cero." };

  const grupo = GRUPOS_GASTO.find((x) => x.grupo === g.grupo);
  if (!grupo) return { error: "Elegí un grupo de la lista." };
  if (grupo.grupo === "Otros" && !g.concepto.trim())
    return { error: "En “Otros” el concepto es obligatorio: es lo único que dice qué fue." };

  const { data: rubro } = await supabase
    .from("categorias_gasto")
    .select("id")
    .eq("nombre", grupo.rubro)
    .is("deleted_at", null)
    .maybeSingle();
  if (!rubro) return { error: `No se encontró el rubro “${grupo.rubro}”.` };

  const cotizacion = await tipoCambioVigente(supabase);
  if (g.moneda === "ARS" && !cotizacion)
    return {
      error:
        "No hay cotización del dólar cargada: sin ella el importe en pesos no se puede convertir. Traela desde Ajustes.",
    };

  const { error } = await supabase.from("gastos").insert({
    fecha: g.fecha,
    categoria_gasto_id: rubro.id,
    descripcion: g.concepto.trim() || null,
    monto: g.monto,
    moneda_original: g.moneda,
    tipo_cambio_snapshot: cotizacion?.valor ?? null,
    fuente_conversion: cotizacion?.fuente ?? null,
  });
  if (error) return { error: error.message };
  return listo();
}

/**
 * Confirma que una cuota se cobró, en una fecha. Saca la demora si la tenía.
 * Con null vuelve a quedar sin confirmar: se rige otra vez por la regla del
 * margen (por acreditar o cobrada asumida).
 */
export async function marcarCuota(
  vencimientoId: string,
  cobradoEl: string | null,
): Promise<Resultado> {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { error } = await supabase
    .from("vencimientos")
    .update({
      cobrado_el: cobradoEl,
      ...(cobradoEl ? { demorada: false } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", vencimientoId);

  if (error) return { error: error.message };
  return listo();
}

/**
 * Avisa que una cuota no entró. Queda demorada —- cuenta como deuda y
 * aparece en notificaciones y en el calendario—- hasta que se marque cobrada.
 */
export async function avisarDemora(
  vencimientoId: string,
  nota?: string,
): Promise<Resultado> {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { error } = await supabase
    .from("vencimientos")
    .update({
      demorada: true,
      demorada_el: new Date().toISOString().slice(0, 10),
      demorada_nota: nota?.trim() || null,
      cobrado_el: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", vencimientoId);

  if (error) return { error: error.message };
  return listo();
}

/**
 * Anota dónde quedó el archivo del comprobante.
 *
 * El archivo lo sube el navegador directo al bucket privado —- una foto de
 * 4 MB no entra por una Server Action —- y esto solo guarda la ruta.
 */
export async function registrarArchivo(
  liquidacionId: string,
  ruta: string,
): Promise<Resultado> {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { error } = await supabase
    .from("liquidaciones")
    .update({ archivo: ruta, updated_at: new Date().toISOString() })
    .eq("id", liquidacionId);

  if (error) return { error: error.message };
  return listo();
}

/**
 * Cierra la pregunta pendiente de una liquidación con lo que contestó el campo.
 *
 * La respuesta no se pierde: pasa a la nota con fecha, así dentro de un año
 * se sigue sabiendo por qué el número es el que es.
 */
export async function responderPregunta(
  liquidacionId: string,
  respuesta: string,
): Promise<Resultado> {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };
  if (!respuesta.trim()) return { error: "Escribí qué contestó el campo." };

  const { data: actual, error: errorLectura } = await supabase
    .from("liquidaciones")
    .select("pregunta, nota")
    .eq("id", liquidacionId)
    .maybeSingle();

  if (errorLectura || !actual)
    return { error: errorLectura?.message ?? "No se encontró la liquidación." };

  const hoy = new Date().toISOString().slice(0, 10).split("-").reverse().join("/");
  const agregado = `Pregunta: ${actual.pregunta ?? "—"} Respuesta del campo (${hoy}): ${respuesta.trim()}`;

  const { error } = await supabase
    .from("liquidaciones")
    .update({
      pregunta: null,
      nota: actual.nota ? `${actual.nota}\n\n${agregado}` : agregado,
      updated_at: new Date().toISOString(),
    })
    .eq("id", liquidacionId);

  if (error) return { error: error.message };
  return listo();
}
