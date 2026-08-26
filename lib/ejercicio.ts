/**
 * Cálculos del ejercicio ganadero.
 *
 * Viven acá y no en la página porque son las definiciones del negocio, no
 * presentación: qué se considera capital, qué se considera resultado y sobre
 * qué se mide el retorno. Si algún día dos pantallas muestran un retorno
 * distinto, es un bug, y este archivo es el único lugar donde arreglarlo.
 */

import {
  hectareasGanaderas,
  hectareasPropias,
  valorDeLosCampos,
} from "./campos";
import {
  CAMPOS,
  EJERCICIO,
  RESULTADO_EJERCICIO,
  RETORNO_POR_EJERCICIO,
  EXPOSICION,
} from "./fixtures";

/**
 * Valor de los campos. No incluye mejoras ni instalaciones: solo tierra.
 *
 * Cada campo a su propia tasación: Don Pancho vale 900 la hectárea y La Media
 * Luna 400, así que un promedio de las dos daría un capital que no existe. Lo
 * dado en arrendamiento entra igual —- es tierra del dueño, la trabaje él o
 * un tercero.
 */
export function valorDelCampo(): number {
  return valorDeLosCampos(CAMPOS);
}

/**
 * Capital invertido: campo más hacienda.
 *
 * La tierra entra porque es capital inmovilizado del dueño: medir el retorno
 * contra el rodeo solo lo multiplica por cinco y da una lectura que ninguna
 * otra inversión podría igualar — no porque el negocio sea extraordinario,
 * sino porque el denominador está mal.
 */
export function capital(hacienda: number): number {
  return valorDelCampo() + hacienda;
}

export type ResumenEjercicio = {
  /** Campo + hacienda al inicio del ejercicio. */
  capitalInicial: number;
  /** Campo + hacienda al cierre. */
  capitalFinal: number;
  capitalDelta: number;
  /** Lo que quedó más de hacienda en el campo, vendido o no. */
  variacionHacienda: number;
  /**
   * Ventas − gasto OPERATIVO + variación de hacienda.
   *
   * Los retiros no entran: son distribución al dueño, no costo de producir.
   * Esta es la línea que mide al negocio y al que lo administra.
   */
  resultado: number;
  resultadoDelta: number;
  /**
   * Distribuciones al dueño: plata que sale del campo SIN trabajo a cambio,
   * como el departamento. Un sueldo por administrar el campo no entra acá —-
   * ese laburo habría que pagarlo igual con un tercero, así que es gasto
   * operativo fijo.
   */
  retiros: number;
  /** Resultado de la operación menos los retiros: lo que quedó adentro. */
  resultadoRetenido: number;
  /** Qué parte del resultado de la operación se distribuyó. */
  retirosSobreResultado: number;
  /** Apreciación de la tierra en el ejercicio: pasa sin criar una vaca. */
  apreciacionTierra: number;
  /** Resultado de la operación MÁS apreciación, sobre el capital al inicio. */
  retorno: number;
  /** Diferencia en puntos porcentuales contra el ejercicio anterior. */
  retornoDeltaPuntos: number;
  /** Promedio de los ejercicios cerrados. */
  retornoPromedio: number;
  retornoAnterior: number;
  retornoMejor: number;
  /** Capital por hectárea propia. */
  capitalPorHectarea: number;
  /** Las hectáreas que sostienen hacienda: propias menos arrendadas. */
  hectareasGanaderas: number;
  /** Gasto del ejercicio dividido por los kilos vendidos. */
  costoPorKilo: number;
  /** Promedio ponderado de lo que se cobró por kilo. */
  precioPorKilo: number;
  margenPorKilo: number;
  margenPorKiloRelativo: number;
  /** Cuánto de lo vendido en el ejercicio sigue sin cobrarse. */
  vencidoSobreVentas: number;
  /** Qué parte de las ventas concentra el comprador principal. */
  concentracionComprador: number;
  /** Días desde el cierre del último dato cargado. */
  diasDesdeElCierre: number;
};

export function resumenDelEjercicio(hoy = new Date()): ResumenEjercicio {
  const {
    ventas,
    gastos,
    retiros,
    haciendaInicial,
    haciendaFinal,
    kilosVendidos,
    resultadoAnterior,
  } = RESULTADO_EJERCICIO;

  // El capital inicial lleva la tasación de ENTONCES, no la de hoy: con la de
  // hoy, la apreciación de la tierra desaparece del denominador y el retorno
  // sale mal —- y encima se vuelve imposible separar gestión de apreciación.
  const capitalInicial =
    RESULTADO_EJERCICIO.valorCampoInicial + haciendaInicial;
  const apreciacionTierra =
    valorDelCampo() - RESULTADO_EJERCICIO.valorCampoInicial;
  const capitalFinal = capital(haciendaFinal);
  const variacionHacienda = haciendaFinal - haciendaInicial;
  // Acá `gastos` es SOLO el operativo. Si los retiros entraran, el retorno
  // saldría más bajo de lo que rinde el negocio y nadie podría distinguir un
  // mal año de producción de un año de retiros grandes.
  const resultado = ventas - gastos + variacionHacienda;
  // Retorno TOTAL del capital: lo que aportó la ganadería más lo que se apreció
  // la tierra sola. La descomposición vive en lib/inversor.ts.
  const retorno = (resultado + apreciacionTierra) / capitalInicial;

  const cerrados = RETORNO_POR_EJERCICIO;
  const anterior = cerrados.at(-2)?.retorno ?? 0;
  const promedio =
    cerrados.reduce((total, e) => total + e.retorno, 0) / cerrados.length;

  const costoPorKilo = gastos / kilosVendidos;
  const precioPorKilo = ventas / kilosVendidos;

  return {
    capitalInicial,
    capitalFinal,
    capitalDelta: capitalFinal / capitalInicial - 1,
    variacionHacienda,
    resultado,
    apreciacionTierra,
    resultadoDelta: resultado / resultadoAnterior - 1,
    retiros,
    resultadoRetenido: resultado - retiros,
    retirosSobreResultado: resultado > 0 ? retiros / resultado : 0,
    retorno,
    retornoDeltaPuntos: retorno - anterior,
    retornoPromedio: promedio,
    retornoAnterior: anterior,
    retornoMejor: Math.max(...cerrados.slice(0, -1).map((e) => e.retorno)),
    // Sobre las hectáreas propias: es capital sobre capital. Las cifras
    // productivas —- carga, kilos por hectárea —- van sobre las ganaderas, que
    // son menos cuando hay campo arrendado.
    capitalPorHectarea: capitalFinal / hectareasPropias(CAMPOS),
    hectareasGanaderas: hectareasGanaderas(CAMPOS),
    costoPorKilo,
    precioPorKilo,
    margenPorKilo: precioPorKilo - costoPorKilo,
    margenPorKiloRelativo: (precioPorKilo - costoPorKilo) / precioPorKilo,
    vencidoSobreVentas: EXPOSICION.cobranzaVencida / ventas,
    concentracionComprador: EXPOSICION.ventasDelPrincipal / ventas,
    diasDesdeElCierre: diasEntre(EJERCICIO.cerradoAl, hoy),
  };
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
 * El período del negocio va de julio a junio, así que una venta de agosto de
 * 2026 es del ejercicio 2026/27 y una de mayo de 2026, del 2025/26. Calcularlo
 * mal manda la nota —- y mañana la comparación entre campañas —- al año
 * equivocado.
 */
export function ejercicioDe(fechaISO: string): string {
  const [anio, mes] = fechaISO.split("-").map(Number);
  if (!anio || !mes) return "";
  const inicio = mes >= 7 ? anio : anio - 1;
  return `${inicio}/${String(inicio + 1).slice(2)}`;
}
