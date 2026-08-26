"use server";

import { redirect } from "next/navigation";

import { crearClienteServidor } from "@/lib/supabase/servidor";

/**
 * Entrar con mail y contraseña.
 *
 * Devuelve el error como texto en vez de tirar: un login que explota en una
 * pantalla de error de Next no le dice a nadie que se equivocó la contraseña.
 */
export async function iniciarSesion(
  _estadoPrevio: { error: string | null },
  formData: FormData,
): Promise<{ error: string | null }> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const volver = String(formData.get("volver") ?? "/dashboard");

  if (!email || !password) {
    return { error: "Faltan el mail o la contraseña." };
  }

  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Credenciales mal escritas y sistema caído no son lo mismo, y decirle
    // "contraseña incorrecta" a alguien que la escribió bien lo manda a
    // probar diez veces. El 400 sí es credencial; el resto es del lado del
    // servidor y se muestra como tal.
    if (error.status === 400) {
      // Supabase no distingue mail inexistente de contraseña equivocada, a
      // propósito: confirmar qué mails existen es filtrar usuarios.
      return { error: "Mail o contraseña incorrectos." };
    }
    return {
      error: `No se pudo entrar: el servidor respondió ${error.status ?? "un error"}. Probá de nuevo en un minuto.`,
    };
  }

  redirect(volver.startsWith("/") ? volver : "/dashboard");
}

export async function cerrarSesion() {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  redirect("/login");
}
