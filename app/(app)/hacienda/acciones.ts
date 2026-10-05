"use server";

import { revalidatePath } from "next/cache";

import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";
import { reconciliar } from "@/lib/datos/existencias";

/**
 * Existencias: cargar un conteo y ajustar lo que no cierra.
 *
 * Un conteo es un hecho con fecha, igual que una venta: no pisa al anterior, se
 * agrega. Así se puede reconstruir qué había en cada momento y, sobre todo,
 * calcular producción hacia atrás —- que es imposible sin un punto de partida.
 */

export type Resultado = { ok: true } | { error: string };

const SIN_PERMISO = "No tenés permiso para cargar existencias.";

async function guardia() {
  const { rol, user } = await sesionActual();
  if (!puedeEscribir(rol)) return null;
  return { supabase: await crearClienteServidor(), user };
}

const listo = (): Resultado => {
  revalidatePath("/", "layout");
  return { ok: true };
};

export type ConteoEntrada = {
  categoriaId: string;
  potreroId?: string | null;
  cabezas: number;
  pesoPromedio?: number | null;
};

/**
 * Guarda un conteo entero, con su fecha y su tipo.
 *
 * `apertura` es el saldo con el que arranca un ejercicio —- el dato que hoy
 * falta y que obliga a estimar el inventario inicial—-, `conteo` es una
 * recorrida cualquiera y `cierre` es la foto final de la campaña.
 *
 * Reemplaza lo que hubiera de esa misma fecha: cargar dos veces el conteo del
 * 30 de junio tiene que dejar UNA foto, no dos ganados superpuestos.
 */
export async function guardarConteo(
  fecha: string,
  tipo: "apertura" | "conteo" | "cierre",
  filas: ConteoEntrada[],
  nota?: string,
): Promise<Resultado> {
  const g = await guardia();
  if (!g) return { error: SIN_PERMISO };
  if (!fecha) return { error: "Falta la fecha del conteo." };

  const utiles = filas.filter((f) => f.categoriaId && f.cabezas >= 0);
  if (utiles.length === 0) return { error: "No hay categorías con cabezas." };

  const { error: errorBaja } = await g.supabase
    .from("existencias")
    .update({ deleted_at: new Date().toISOString() })
    .eq("fecha", fecha)
    .is("deleted_at", null);

  if (errorBaja) return { error: errorBaja.message };

  const { error } = await g.supabase.from("existencias").insert(
    utiles.map((f) => ({
      fecha,
      tipo,
      categoria_id: f.categoriaId,
      potrero_id: f.potreroId || null,
      cabezas: f.cabezas,
      peso_promedio: f.pesoPromedio ?? null,
      nota: nota || null,
    })),
  );

  if (error) return { error: error.message };
  return listo();
}

/**
 * Cierra la diferencia entre el conteo y los movimientos.
 *
 * No toca el conteo: crea un movimiento de ajuste por cada categoría que no
 * cierra, con la fecha del conteo y apuntando a él. La diferencia queda
 * explicada en el libro de movimientos —- que es donde alguien la va a buscar
 * dentro de tres años —- en vez de desaparecer.
 */
export async function ajustarPorConteo(fecha: string): Promise<Resultado> {
  const g = await guardia();
  if (!g) return { error: SIN_PERMISO };

  const rec = await reconciliar(fecha);
  const pendientes = rec.filas.filter((f) => f.diferencia !== 0);
  if (pendientes.length === 0) {
    return { error: "No hay diferencias que ajustar: el conteo ya cierra." };
  }

  const { data: categorias } = await g.supabase
    .from("categorias_hacienda")
    .select("id, nombre")
    .is("deleted_at", null);

  const { data: conteo } = await g.supabase
    .from("existencias")
    .select("id")
    .eq("fecha", fecha)
    .is("deleted_at", null)
    .limit(1)
    .maybeSingle();

  const idDe = new Map((categorias ?? []).map((c) => [c.nombre, c.id]));

  const { error } = await g.supabase.from("movimientos_hacienda").insert(
    pendientes.map((f) => ({
      fecha,
      categoria_id: idDe.get(f.categoria)!,
      cantidad: f.diferencia,
      tipo: "ajuste",
      existencia_id: conteo?.id ?? null,
      nota: `Ajuste por conteo del ${fecha}: el campo contó ${f.contado} y los movimientos daban ${f.teorico}.`,
    })),
  );

  if (error) return { error: error.message };
  return listo();
}

export type NuevoMovimiento = {
  fecha: string;
  tipo: "nacimiento" | "muerte" | "recategorizacion" | "ajuste";
  categoria: string;
  /** Solo en un cambio de categoría: a cuál pasan. */
  categoriaDestino?: string;
  /** En positivo; el tipo pone el signo. Un ajuste acepta negativo. */
  cantidad: number;
  motivo?: string;
};

/**
 * Carga un movimiento de hacienda que no es compra ni venta.
 *
 * Las compras y ventas NO se cargan acá: van en Operaciones y el stock las
 * toma de ahí. Cargarlas también como movimiento contaría el mismo animal dos
 * veces.
 *
 * El signo lo pone el tipo: un nacimiento suma, una muerte resta. El cambio
 * de categoría son dos filas unidas por `grupo` —- baja en una, alta en la
 * otra —- y no cambia el total del campo.
 */
export async function guardarMovimiento(
  m: NuevoMovimiento,
): Promise<Resultado> {
  const g = await guardia();
  if (!g) return { error: SIN_PERMISO };
  if (!m.fecha) return { error: "Falta la fecha." };
  if (!Number.isInteger(m.cantidad) || m.cantidad === 0)
    return { error: "La cantidad tiene que ser un número entero distinto de cero." };
  if (m.tipo !== "ajuste" && m.cantidad < 0)
    return { error: "Cargá la cantidad en positivo: el tipo ya dice si suma o resta." };
  if (m.tipo === "ajuste" && !m.motivo?.trim())
    return { error: "Un ajuste necesita un motivo: es lo único que lo explica dentro de un año." };

  const { data: categorias } = await g.supabase
    .from("categorias_hacienda")
    .select("id, nombre")
    .is("deleted_at", null);
  const idDe = (n?: string) => categorias?.find((c) => c.nombre === n)?.id;

  const origen = idDe(m.categoria);
  if (!origen) return { error: `No existe la categoría “${m.categoria}”.` };
  const nota = m.motivo?.trim() || null;

  if (m.tipo === "recategorizacion") {
    const destino = idDe(m.categoriaDestino);
    if (!destino)
      return { error: "En un cambio de categoría hay que elegir a qué categoría pasan." };
    if (destino === origen)
      return { error: "La categoría de destino tiene que ser distinta de la de origen." };
    const grupo = crypto.randomUUID();
    const texto = `${m.categoria} → ${m.categoriaDestino}${nota ? `. ${nota}` : ""}`;
    const { error } = await g.supabase.from("movimientos_hacienda").insert([
      { fecha: m.fecha, tipo: "recategorizacion", categoria_id: origen, cantidad: -m.cantidad, grupo, nota: texto },
      { fecha: m.fecha, tipo: "recategorizacion", categoria_id: destino, cantidad: m.cantidad, grupo, nota: texto },
    ]);
    if (error) return { error: error.message };
    return listo();
  }

  const cantidad =
    m.tipo === "muerte" ? -Math.abs(m.cantidad) : m.tipo === "nacimiento" ? Math.abs(m.cantidad) : m.cantidad;

  const { error } = await g.supabase.from("movimientos_hacienda").insert({
    fecha: m.fecha,
    tipo: m.tipo,
    categoria_id: origen,
    cantidad,
    nota,
  });
  if (error) return { error: error.message };
  return listo();
}

/**
 * Si el calendario tenía ese dato como pendiente ("Tacto 2024 — pedir el
 * dato"), se da por resuelto: el dato ya está cargado y la pregunta a Nicolás
 * no tiene que seguir en la lista.
 */
async function resolverPendiente(
  supabase: Awaited<ReturnType<typeof crearClienteServidor>>,
  tipo: "tacto" | "destete",
  fecha: string,
) {
  const anio = fecha.slice(0, 4);
  await supabase
    .from("eventos_campo")
    .update({
      estado: "registrado",
      fecha,
      respuesta: "Cargado desde Hacienda › Producción.",
      updated_at: new Date().toISOString(),
    })
    .eq("tipo", tipo)
    .eq("estado", "pedir_dato")
    .gte("fecha", `${anio}-01-01`)
    .lte("fecha", `${anio}-12-31`)
    .is("deleted_at", null);
}

export type NuevoTacto = {
  fecha: string;
  lote: string;
  revisadas: number;
  prenadas: number;
  nota?: string;
};

/** Carga un tacto: cuántas vacas se revisaron y cuántas quedaron preñadas. */
export async function guardarTacto(t: NuevoTacto): Promise<Resultado> {
  const g = await guardia();
  if (!g) return { error: SIN_PERMISO };
  if (!t.fecha) return { error: "Falta la fecha del tacto." };
  if (!Number.isInteger(t.revisadas) || t.revisadas <= 0)
    return { error: "Las vacas revisadas tienen que ser un número entero mayor a cero." };
  if (!Number.isInteger(t.prenadas) || t.prenadas < 0)
    return { error: "Las preñadas tienen que ser un número entero." };
  if (t.prenadas > t.revisadas)
    return { error: "Las preñadas no pueden ser más que las revisadas." };

  const { error } = await g.supabase.from("prenez").insert({
    fecha: t.fecha,
    lote_o_categoria: t.lote.trim() || "Vacas de cría (rodeo general)",
    cantidad_diagnosticada: t.revisadas,
    cantidad_prenada: t.prenadas,
    estado: "confirmado",
    nota: t.nota?.trim() || null,
  });
  if (error) return { error: error.message };

  await resolverPendiente(g.supabase, "tacto", t.fecha);
  return listo();
}

export type NuevoDestete = {
  fecha: string;
  terneros: number;
  /** Opcional: si no se pesó, queda vacío y no se inventa. */
  pesoPromedio?: number | null;
  nota?: string;
};

/** Carga un destete: cuántos terneros y, si se pesaron, con qué peso. */
export async function guardarDestete(d: NuevoDestete): Promise<Resultado> {
  const g = await guardia();
  if (!g) return { error: SIN_PERMISO };
  if (!d.fecha) return { error: "Falta la fecha del destete." };
  if (!Number.isInteger(d.terneros) || d.terneros <= 0)
    return { error: "Los terneros tienen que ser un número entero mayor a cero." };
  if (d.pesoPromedio != null && !(d.pesoPromedio > 0))
    return { error: "El peso promedio tiene que ser mayor a cero, o quedar vacío." };

  const { error } = await g.supabase.from("destete").insert({
    fecha: d.fecha,
    cantidad_terneros: d.terneros,
    peso_promedio: d.pesoPromedio ?? null,
    estado: "confirmado",
    nota: d.nota?.trim() || null,
  });
  if (error) return { error: error.message };

  await resolverPendiente(g.supabase, "destete", d.fecha);
  return listo();
}
