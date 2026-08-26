import { cookies } from "next/headers";

import { COOKIE_MONEDA, esMoneda, type Moneda } from "@/lib/moneda";
import {
  formatUSD,
  formatMoneda,
  formatPrecioPorKg,
  type MoneyOptions,
} from "@/lib/format";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { tipoCambioVigente } from "@/lib/tipo-cambio";

/**
 * La misma moneda que ve el cliente, pero para las pantallas del servidor.
 *
 * El dashboard y las cobranzas se arman en el server, así que no pueden usar el
 * contexto de React. Leen la misma cookie y la misma cotización, así que las
 * dos capas siempre coinciden: no existe una pantalla en pesos con una celda en
 * dólares.
 *
 * Devuelve funciones ya listas para formatear —- `dinero()` y `precioPorKg()`
 * —- para que ninguna página tenga que acordarse de convertir antes de mostrar.
 */
export async function monedaActual() {
  const cookieStore = await cookies();
  const supabase = await crearClienteServidor();
  const cotizacion = await tipoCambioVigente(supabase);

  const preferida: Moneda = esMoneda(cookieStore.get(COOKIE_MONEDA)?.value);

  // Sin cotización no hay pesos posibles: se muestra en dólares antes que
  // inventar un tipo de cambio.
  const moneda: Moneda = cotizacion ? preferida : "USD";
  const tipoCambio = cotizacion?.valor ?? null;

  const aMostrar = (valorUSD: number) =>
    moneda === "ARS" && tipoCambio !== null ? valorUSD * tipoCambio : valorUSD;

  return {
    moneda,
    tipoCambio,
    fecha: cotizacion?.fecha ?? null,
    /** Con qué casa se convirtió: parte de la respuesta, no un detalle. */
    fuente: cotizacion?.fuente ?? null,
    /**
     * En dólares SIEMPRE, ignorando el switch.
     *
     * Todo lo que atraviesa el tiempo se reporta en dólares: retorno, patrimonio,
     * comparación entre ejercicios, la serie de trimestres. Un 13% nominal en
     * pesos no dice nada —- con la inflación argentina puede ser una pérdida
     * grande en términos reales—- y comparar un ejercicio en pesos contra otro
     * medido en dólares es comparar cosas distintas en la misma pantalla.
     *
     * El switch de pesos sirve para el período corriente, para que el
     * Administrador reconozca los números de sus planillas. Nada más.
     */
    dolares: (valorUSD: number, options: MoneyOptions = {}) =>
      formatUSD(valorUSD, options),
    /** Un importe en dólares canónicos, escrito en la moneda elegida. */
    dinero: (valorUSD: number, options: MoneyOptions = {}) =>
      formatMoneda(aMostrar(valorUSD), moneda, options),
    /** Un precio por kilo, con los decimales que corresponden a cada moneda. */
    precioPorKg: (valorUSD: number) =>
      formatPrecioPorKg(aMostrar(valorUSD), moneda),
    aMostrar,
  };
}
