"use server";

import { revalidatePath } from "next/cache";

import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";
import { calcularCierre } from "@/lib/datos/cierre";
import { traerEjercicios } from "@/lib/datos/ejercicios";

/**
 * Cerrar un ejercicio: calcular su resultado y dejarlo escrito.
 *
 * Todos se cierran con la misma fórmula, así que dejan de ser comparaciones
 * entre cosas distintas. Y cerrar no congela: se puede volver a correr cuando
 * entren los datos que faltaban, y recalcula.
 */
export async function cerrarEjercicio(
  etiqueta: string,
): Promise<{ ok: true; faltantes: string[] } | { error: string }> {
  const { rol, user } = await sesionActual();
  if (!puedeEscribir(rol)) {
    return { error: "No tenés permiso para cerrar ejercicios." };
  }

  const ejercicios = await traerEjercicios();
  const ejercicio = ejercicios.find((e) => e.etiqueta === etiqueta);
  if (!ejercicio) return { error: "Ese ejercicio no existe." };

  const c = await calcularCierre(ejercicio);
  const supabase = await crearClienteServidor();

  const { error } = await supabase
    .from("ejercicios")
    .update({
      ventas: c.ventas,
      gasto_operativo: c.gastoOperativo,
      retiros: c.retiros,
      kilos_vendidos: c.kilosVendidos,
      hacienda_final: c.haciendaFinal,
      valor_campo_final: c.valorCampoFinal,
      superficie_ganadera_ha: c.hectareasGanaderas,
      // El resultado y el retorno se escriben SOLO si el cálculo está completo:
      // media fórmula guardada como número cerrado es exactamente el dato que
      // después nadie puede defender.
      resultado: c.faltantes.length === 0 ? c.resultado : null,
      retorno: c.faltantes.length === 0 ? c.retorno : null,
      cerrado_por: user?.id ?? null,
      cerrado_en: new Date().toISOString(),
    })
    .eq("etiqueta", etiqueta);

  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { ok: true, faltantes: c.faltantes };
}

/** Recalcula todos: la serie histórica queda con una sola definición. */
export async function cerrarTodos(): Promise<
  { ok: true; cerrados: number; incompletos: string[] } | { error: string }
> {
  const ejercicios = await traerEjercicios();
  const incompletos: string[] = [];

  for (const e of ejercicios) {
    const r = await cerrarEjercicio(e.etiqueta);
    if ("error" in r) return r;
    if (r.faltantes.length > 0) incompletos.push(e.etiqueta);
  }

  return { ok: true, cerrados: ejercicios.length, incompletos };
}
