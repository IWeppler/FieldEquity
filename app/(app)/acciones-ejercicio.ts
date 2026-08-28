"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { COOKIE_EJERCICIO } from "@/lib/datos/ejercicio-elegido";

/**
 * Cambiar el ejercicio que se está mirando.
 *
 * Se guarda en cookie y no en la URL de cada pantalla: el período tiene que
 * seguir siendo el mismo cuando el Inversor pasa del dashboard a ventas o a
 * producción. Un año que se resetea al navegar hace que alguien compare sin
 * darse cuenta dos períodos distintos.
 */
export async function elegirEjercicio(etiqueta: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_EJERCICIO, etiqueta, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  // Cambia el período de TODA la app, no de una pantalla.
  revalidatePath("/", "layout");
  return { ok: true as const };
}
