"use server";

import { revalidatePath } from "next/cache";

import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";

/**
 * La nota del ejercicio: dos líneas de quien estuvo en el campo.
 *
 * Vive fuera del dashboard porque se escribe al cargar los datos, no al
 * leerlos: es ahí cuando quien la escribe se acuerda de la inundación.
 *
 * Sin esto, una campaña rara —- las inundaciones que obligaron a vender
 * terneros y vacas antes de tiempo —- se lee como error de carga o mala
 * gestión. Con esto, se lee sola desde el otro lado del Atlántico.
 */
export async function guardarNotaEjercicio(
  etiqueta: string,
  nota: string,
): Promise<{ ok: boolean; error?: string }> {
  const { user, rol } = await sesionActual();
  if (!user) return { ok: false, error: "Hay que entrar al sistema." };
  if (!puedeEscribir(rol)) {
    return { ok: false, error: "Tu usuario no puede editar la nota." };
  }

  const limpia = nota.trim();
  // 600 caracteres: dos o tres líneas. El límite es del lado del producto, no
  // de la base —- una nota que se vuelve un informe deja de leerse.
  if (limpia.length > 600) {
    return { ok: false, error: "La nota no puede pasar de 600 caracteres." };
  }

  const supabase = await crearClienteServidor();
  const { error } = await supabase
    .from("ejercicios")
    .update({ nota: limpia === "" ? null : limpia })
    .eq("etiqueta", etiqueta)
    .is("deleted_at", null);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard");
  return { ok: true };
}
