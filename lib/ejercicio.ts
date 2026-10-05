/**
 * Cálculos del ejercicio ganadero.
 *
 * Viven acá y no en la página porque son las definiciones del negocio, no
 * presentación: qué se considera capital, qué se considera resultado y sobre
 * qué se mide el retorno. Si algún día dos pantallas muestran un retorno
 * distinto, es un bug, y este archivo es el único lugar donde arreglarlo.
 */

import { valorDeLosCampos } from "./campos";
import type { Campo } from "./dominio";

/**
 * Valor de los campos. No incluye mejoras ni instalaciones: solo tierra.
 *
 * Cada campo a su propia tasación: Don Pancho vale 900 la hectárea y La Media
 * Luna 400, así que un promedio de las dos daría un capital que no existe. Lo
 * dado en alquiler entra igual —- es tierra del dueño, la trabaje él o
 * un tercero.
 */
export function valorDelCampo(campos: Campo[]): number {
  return valorDeLosCampos(campos);
}

/**
 * Capital invertido: campo más hacienda.
 *
 * La tierra entra porque es capital inmovilizado del dueño: medir el retorno
 * contra el ganado solo lo multiplica por cinco y da una lectura que ninguna
 * otra inversión podría igualar — no porque el negocio sea extraordinario,
 * sino porque el denominador está mal.
 */
export function capital(campos: Campo[], hacienda: number): number {
  return valorDelCampo(campos) + hacienda;
}

/** Días enteros entre una fecha ISO y hoy. Nunca negativo. */
export function diasEntre(desdeISO: string, hasta: Date): number {
  const desde = new Date(`${desdeISO}T00:00:00`);
  const dias = Math.floor((hasta.getTime() - desde.getTime()) / 86_400_000);
  return Math.max(0, dias);
}

/**
 * A qué ejercicio pertenece una fecha.
 *
 * El período del negocio suele ir de julio a junio, así que una venta de agosto
 * de 2026 es del ejercicio 2026/27 y una de mayo de 2026, del 2025/26.
 * Calcularlo mal manda la nota —- y la comparación entre campañas —- al año
 * equivocado.
 *
 * El mes de apertura es un parámetro y no una constante: un establecimiento que
 * cierra en otro mes tenía todas las fechas mal sin forma de corregirlo. Julio
 * queda como default porque es lo habitual en ganadería.
 */
export function ejercicioDe(fechaISO: string, mesDeInicio = 7): string {
  const [anio, mes] = fechaISO.split("-").map(Number);
  if (!anio || !mes) return "";
  const inicio = mes >= mesDeInicio ? anio : anio - 1;
  return `${inicio}/${String(inicio + 1).slice(2)}`;
}
