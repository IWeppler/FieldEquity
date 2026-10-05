"use server";

import { revalidatePath } from "next/cache";

import { crearClienteServidor } from "@/lib/supabase/servidor";

/**
 * Marcar notificaciones como leídas. Es por usuario: que uno la lea no la
 * saca de la campana del otro.
 */
export async function marcarLeidas(
  claves: string[],
): Promise<{ ok: true } | { error: string }> {
  if (claves.length === 0) return { ok: true };
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Hay que entrar al sistema." };

  const { error } = await supabase.from("notificaciones_leidas").upsert(
    claves.map((clave) => ({ usuario_id: user.id, clave })),
    { onConflict: "usuario_id,clave", ignoreDuplicates: true },
  );
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}
