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
 * 30 de junio tiene que dejar UNA foto, no dos rodeos superpuestos.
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
