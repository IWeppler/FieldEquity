/**
 * Las constantes de moneda, en un módulo sin `"use client"`.
 *
 * Vivían en el archivo del provider, y eso las rompía en el servidor: en un
 * módulo marcado `"use client"`, TODAS las exportaciones se vuelven referencias
 * de cliente cuando las importa un Server Component. `MONEDA_POR_DEFECTO`
 * llegaba `undefined`, la comparación contra "ARS" fallaba y las pantallas del
 * servidor mostraban dólares mientras las del cliente mostraban pesos —- en la
 * misma página.
 *
 * Regla que deja el episodio: si un valor lo van a leer las dos capas, no puede
 * vivir en un archivo de cliente.
 */

export type Moneda = "ARS" | "USD";

/**
 * Pesos. Es la moneda en la que se factura, se paga el flete y se cobra la
 * hacienda; el dólar queda a un click para leer el patrimonio.
 */
export const MONEDA_POR_DEFECTO: Moneda = "ARS";

/** La elección viaja en cookie para que el server render arranque igual. */
export const COOKIE_MONEDA = "moneda";

export function esMoneda(valor: string | undefined): Moneda {
  return valor === "USD" ? "USD" : MONEDA_POR_DEFECTO;
}
