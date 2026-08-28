import { cookies } from "next/headers";

import { traerEjercicios, type Ejercicio } from "./ejercicios";

/**
 * Qué ejercicio se está mirando, en TODAS las pantallas.
 *
 * Vivía en la URL, y eso alcanzaba para que el selector filtrara —- pero se
 * perdía al navegar: elegías 2023/24 en el dashboard, entrabas a Ventas y
 * volvías al corriente sin aviso. Un período que cambia solo cuando cambiás de
 * pantalla es peor que no poder elegirlo.
 *
 * Ahora la elección vive en una cookie, igual que la moneda, y la URL la puede
 * pisar: así el ejercicio atraviesa la sesión entera y un link con
 * `?ejercicio=2023/24` sigue funcionando para mandarle una pantalla a alguien.
 */

export const COOKIE_EJERCICIO = "ejercicio";

export async function ejercicioActual(
  param?: string | string[],
): Promise<{ ejercicios: Ejercicio[]; elegido: Ejercicio | null }> {
  const ejercicios = await traerEjercicios();
  if (ejercicios.length === 0) return { ejercicios, elegido: null };

  const deLaUrl = Array.isArray(param) ? param[0] : param;
  const deLaCookie = (await cookies()).get(COOKIE_EJERCICIO)?.value;

  // Si el guardado ya no existe —- se borró el ejercicio, cambió la etiqueta —-
  // gana el más reciente en vez de dejar la pantalla vacía.
  const elegido =
    ejercicios.find((e) => e.etiqueta === deLaUrl) ??
    ejercicios.find((e) => e.etiqueta === deLaCookie) ??
    ejercicios[0];

  return { ejercicios, elegido };
}

/** El rango de fechas que consumen los listados. */
export const rangoDe = (e: Ejercicio | null) =>
  e ? { desde: e.desde, hasta: e.hasta } : null;
