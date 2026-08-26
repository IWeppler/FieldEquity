"use server";

import { revalidatePath } from "next/cache";

import { crearClienteServidor, sesionActual } from "@/lib/supabase/servidor";
import { puedeEscribir } from "@/lib/supabase/servidor";

/**
 * Con qué dólar valúa el establecimiento.
 *
 * Es una decisión del negocio y no una preferencia de pantalla: cambia TODA
 * cifra en dólares que no tenga snapshot propio —- patrimonio, retorno,
 * comparación entre ejercicios. Por eso se guarda en la base y solo la puede
 * tocar quien carga datos.
 *
 * Lo ya cargado no se recalcula: cada operación guarda a qué dólar se convirtió
 * cuando se cargó. El criterio de hoy no reescribe la historia.
 */
export async function elegirFuenteDeConversion(fuente: string) {
  if (fuente !== "oficial" && fuente !== "blue") {
    return { error: "Casa desconocida." };
  }

  const { rol } = await sesionActual();
  if (!puedeEscribir(rol)) {
    return { error: "No tenés permiso para cambiar el criterio." };
  }

  const supabase = await crearClienteServidor();
  const { data: fila } = await supabase
    .from("establecimiento")
    .select("id")
    .is("deleted_at", null)
    .limit(1)
    .maybeSingle();

  const { error } = fila
    ? await supabase
        .from("establecimiento")
        .update({ fuente_conversion: fuente })
        .eq("id", fila.id)
    : await supabase
        .from("establecimiento")
        .insert({ nombre: "La Media Luna", fuente_conversion: fuente });

  if (error) return { error: error.message };

  // Cambia el criterio de conversión: todas las pantallas muestran otra cifra.
  revalidatePath("/", "layout");
  return { ok: true };
}
