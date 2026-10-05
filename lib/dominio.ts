/**
 * Los tipos del dominio y las pocas constantes de presentación.
 *
 * Vivían en `lib/fixtures.ts` mezclados con datos inventados, y eso hacía que
 * borrar los fixtures rompiera media app. Acá quedan solo las formas y lo que
 * es marca —- nada que se pueda confundir con un dato del campo.
 */

/** Cómo se llama la explotación en la interfaz. Es marca, no dato. */
export const EXPLOTACION = {
  nombre: "La Media Luna",
  ubicacion: "Tostado, Santa Fé",
} as const;

export type Campo = {
  id: string;
  nombre: string;
  ubicacion: string | null;
  /** Hectáreas del campo. Todas propias: son el capital. */
  hectareas: number | null;
  /**
   * De esas hectáreas, cuántas están dadas en alquiler a un tercero.
   *
   * El uso real vive en `establecimiento_uso`, que es historial con fechas;
   * este número queda como resumen del campo y no manda sobre los indicadores.
   */
  hectareasArrendadas: number;
  /** USD por hectárea y por año que paga el inquilino. */
  rentaPorHectarea: number | null;
  /**
   * El parámetro más sensible del sistema: entra en el capital contra el que
   * se mide TODO retorno, y cada campo vale distinto. Por eso viaja con la
   * fecha de la tasación: un valor sin fecha no se puede discutir.
   */
  valorPorHectarea: number | null;
  tasadoAl: string | null;
};

/**
 * Con menos de tres puntos un gráfico miente: dibuja una tendencia que no
 * existe. Por debajo de este umbral se muestra la comparación contra el
 * período anterior en vez de la serie.
 */
export const MESES_MINIMOS_PARA_GRAFICO = 3;

export type PuntoMensual = {
  mes: string;
  patrimonio: number;
  ingresos: number;
  gastos: number;
};

/**
 * Valor de la hacienda al cierre de cada trimestre.
 *
 * Un punto por trimestre y no por mes porque así se cuenta: el mes intermedio
 * sería interpolación dibujada como si fuera dato.
 */
export type PuntoTrimestral = {
  /** Mes de cierre del trimestre, "YYYY-MM". */
  mes: string;
  /** Etiqueta corta del trimestre: "T3". */
  trimestre: string;
  /** Ejercicio al que pertenece: "2025/26". */
  ejercicio: string;
  hacienda: number;
  /**
   * Cabezas del conteo. Va con el valor porque una serie de valuación se puede
   * mover por dos razones distintas —- más hacienda o mejor precio —- y sin
   * las cabezas al lado no hay forma de saber cuál de las dos fue.
   */
  cabezas?: number;
  /**
   * Kilos en pie del conteo: cabezas por peso (el pesado, o el de referencia
   * de la categoría). Es la medida que no mezcla un ternero con una vaca.
   */
  kilos?: number;
};
