"use server";

import { revalidatePath } from "next/cache";

import type { FilaCSV } from "@/lib/importacion/csv";
import { tipoCambioVigente } from "@/lib/tipo-cambio";
import {
  normalizar,
  plantillaDe,
  validarFilas,
  type Catalogos,
  type TipoImportacion,
} from "@/lib/importacion/plantillas";
import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";

/**
 * Confirmar y revertir una importación.
 *
 * Las dos vuelven a preguntar quién llama: una Server Action se puede invocar
 * con un POST directo, sin pasar por la pantalla. Igual la última palabra la
 * tiene RLS —- un inversor que llegue hasta acá se choca contra la policy —-
 * pero fallar temprano da un error que se entiende.
 *
 * La validación se corre DE NUEVO acá sobre las filas que llegan. La vista
 * previa del navegador es para el que carga; esta es la que decide.
 */

type Resultado =
  | { ok: true; importacionId: string; filas: number }
  | { ok: false; error: string };

async function catalogosActuales(): Promise<
  Catalogos & {
    ids: Record<string, Map<string, string>>;
  }
> {
  const supabase = await crearClienteServidor();

  const [categorias, potreros, rubros] = await Promise.all([
    supabase
      .from("categorias_hacienda")
      .select("id, nombre")
      .is("deleted_at", null),
    supabase.from("potreros").select("id, nombre").is("deleted_at", null),
    supabase
      .from("categorias_gasto")
      .select("id, nombre")
      .is("deleted_at", null),
  ]);

  const mapa = (filas: { id: string; nombre: string }[] | null) =>
    new Map((filas ?? []).map((f) => [normalizar(f.nombre), f.id]));

  return {
    categorias: (categorias.data ?? []).map((c) => c.nombre),
    potreros: (potreros.data ?? []).map((p) => p.nombre),
    rubros: (rubros.data ?? []).map((r) => r.nombre),
    ids: {
      categorias: mapa(categorias.data),
      potreros: mapa(potreros.data),
      rubros: mapa(rubros.data),
    },
  };
}

/** El signo lo pone el tipo, no la planilla: así el stock es un SUM directo. */
function conSigno(tipo: string, cantidad: number): number {
  return tipo === "muerte" ? -Math.abs(cantidad) : Math.abs(cantidad);
}

/**
 * En qué moneda vienen los importes de la planilla.
 *
 * Lo tiene que declarar quien sube el archivo: una planilla de 2022 en pesos y
 * otra de 2026 en dólares se ven idénticas, y adivinar por la magnitud del
 * número es exactamente cómo se arruina una serie de cinco años.
 *
 * Si viene en pesos se guarda el monto TAL CUAL, con la cotización del día de
 * cada operación: los dólares se derivan de ahí y no del cambio de hoy.
 */
export type MonedaPlanilla = "ARS" | "USD";

export async function confirmarImportacion(
  tipo: TipoImportacion,
  archivo: string,
  filas: FilaCSV[],
  monedaPlanilla: MonedaPlanilla = "USD",
): Promise<Resultado> {
  const { user, rol } = await sesionActual();
  if (!user) return { ok: false, error: "Hay que entrar al sistema." };
  if (!puedeEscribir(rol)) {
    return { ok: false, error: "Tu usuario no tiene permiso para importar." };
  }
  if (filas.length === 0)
    return { ok: false, error: "El archivo no trae filas." };

  const plantilla = plantillaDe(tipo);
  const catalogos = await catalogosActuales();
  const validadas = validarFilas(plantilla, filas, catalogos);
  const conError = validadas.filter((f) => f.errores.length > 0);

  if (conError.length > 0) {
    return {
      ok: false,
      error: `Quedaron ${conError.length} filas con errores. Corregí el archivo y volvé a subirlo.`,
    };
  }

  const supabase = await crearClienteServidor();

  const { data: lote, error: errorLote } = await supabase
    .from("importaciones")
    .insert({
      tipo,
      archivo,
      filas: validadas.length,
      importado_por: user.id,
    })
    .select("id")
    .single();

  if (errorLote || !lote) {
    return {
      ok: false,
      error: `No se pudo abrir el lote: ${errorLote?.message}`,
    };
  }

  const v = validadas.map((f) => f.valores);

  // La cotización con la que se convierte lo que viene en pesos. Se sella en
  // cada fila: si mañana cambia el criterio, estas operaciones siguen valiendo
  // lo que valían.
  const cotizacion =
    monedaPlanilla === "ARS" ? await tipoCambioVigente(supabase) : null;

  if (monedaPlanilla === "ARS" && !cotizacion) {
    await supabase.from("importaciones").delete().eq("id", lote.id);
    return {
      ok: false,
      error:
        "La planilla viene en pesos y no hay cotización cargada. Traé el dólar desde Ajustes y volvé a importar: sin tipo de cambio, esos importes no se pueden convertir nunca más.",
    };
  }

  const dinero = {
    moneda_original: monedaPlanilla,
    tipo_cambio_snapshot: cotizacion?.valor ?? null,
    fuente_conversion: cotizacion?.fuente ?? null,
  };
  const idDe = (
    catalogo: "categorias" | "potreros" | "rubros",
    nombre: string,
  ) => catalogos.ids[catalogo].get(normalizar(nombre))!;

  let error: string | null = null;

  if (tipo === "ventas") {
    const { error: e } = await supabase.from("ventas").insert(
      v.map((f) => ({
        importacion_id: lote.id,
        fecha: f.fecha,
        categoria_id: idDe("categorias", f.categoria),
        cantidad: Number(f.cabezas),
        peso: Number(f.kilos),
        precio_por_kg: Number(f.precio_por_kg),
        // El total lo cierra el cliente, no la base: es columna común, no
        // generada, para que una venta cargada offline pueda traer el importe
        // que efectivamente se facturó.
        total: Number(f.kilos) * Number(f.precio_por_kg),
        comision: f.comision ? Number(f.comision) : 0,
        iva: f.iva ? Number(f.iva) : null,
        comprobante: f.comprobante || null,
        comprador: f.comprador || null,
        ...dinero,
      })),
    );
    error = e?.message ?? null;
  }

  if (tipo === "compras") {
    const { error: e } = await supabase.from("compras").insert(
      v.map((f) => ({
        importacion_id: lote.id,
        fecha: f.fecha,
        categoria_id: idDe("categorias", f.categoria),
        cantidad: Number(f.cabezas),
        peso: Number(f.kilos),
        precio_por_kg: Number(f.precio_por_kg),
        total: Number(f.kilos) * Number(f.precio_por_kg),
        iva: f.iva ? Number(f.iva) : null,
        comprobante: f.comprobante || null,
        vendedor: f.vendedor || null,
        ...dinero,
      })),
    );
    error = e?.message ?? null;
  }

  if (tipo === "gastos") {
    const { error: e } = await supabase.from("gastos").insert(
      v.map((f) => ({
        importacion_id: lote.id,
        fecha: f.fecha,
        categoria_gasto_id: idDe("rubros", f.rubro),
        descripcion: f.descripcion || null,
        monto: Number(f.monto),
        // Vacío hereda el tipo del rubro; solo se guarda la excepción.
        tipo: f.tipo || null,
        comprobante: f.comprobante || null,
        ...dinero,
      })),
    );
    error = e?.message ?? null;
  }

  if (tipo === "movimientos") {
    const { error: e } = await supabase.from("movimientos_hacienda").insert(
      v.map((f) => ({
        importacion_id: lote.id,
        fecha: f.fecha,
        tipo: f.tipo,
        categoria_id: idDe("categorias", f.categoria),
        cantidad: conSigno(f.tipo, Number(f.cantidad)),
        potrero_origen_id: f.potrero_origen
          ? idDe("potreros", f.potrero_origen)
          : null,
        potrero_destino_id: f.potrero_destino
          ? idDe("potreros", f.potrero_destino)
          : null,
        nota: f.nota || null,
      })),
    );
    error = e?.message ?? null;
  }

  if (tipo === "existencias") {
    const { error: e } = await supabase.from("existencias").insert(
      v.map((f) => ({
        importacion_id: lote.id,
        fecha: f.fecha,
        categoria_id: idDe("categorias", f.categoria),
        potrero_id: f.potrero ? idDe("potreros", f.potrero) : null,
        cabezas: Number(f.cabezas),
        peso_promedio: f.peso_promedio ? Number(f.peso_promedio) : null,
        tipo: f.tipo || "conteo",
      })),
    );
    error = e?.message ?? null;
  }

  if (tipo === "prenez") {
    const { error: e } = await supabase.from("prenez").insert(
      v.map((f) => ({
        importacion_id: lote.id,
        fecha: f.fecha,
        lote_o_categoria: f.lote,
        cantidad_diagnosticada: Number(f.diagnosticadas),
        cantidad_prenada: Number(f.prenadas),
      })),
    );
    error = e?.message ?? null;
  }

  if (tipo === "destete") {
    const { error: e } = await supabase.from("destete").insert(
      v.map((f) => ({
        importacion_id: lote.id,
        fecha: f.fecha,
        cantidad_terneros: Number(f.terneros),
        peso_promedio: f.peso_promedio ? Number(f.peso_promedio) : null,
      })),
    );
    error = e?.message ?? null;
  }

  if (error) {
    // El lote quedó abierto y sin filas: se marca revertido para que no figure
    // como una importación buena de cero filas.
    await supabase.rpc("revertir_importacion", { p_importacion_id: lote.id });
    return { ok: false, error: `No se pudieron escribir las filas: ${error}` };
  }

  revalidatePath("/importar");
  return { ok: true, importacionId: lote.id, filas: validadas.length };
}

export async function revertirImportacion(
  importacionId: string,
): Promise<{ ok: boolean; borradas?: number; error?: string }> {
  const { user, rol } = await sesionActual();
  if (!user) return { ok: false, error: "Hay que entrar al sistema." };
  if (!puedeEscribir(rol)) {
    return { ok: false, error: "Tu usuario no tiene permiso para revertir." };
  }

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("revertir_importacion", {
    p_importacion_id: importacionId,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/importar");
  return { ok: true, borradas: data ?? 0 };
}
