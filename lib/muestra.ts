/**
 * Datos de muestra para el design system.
 *
 * Son inventados y NO los usa ninguna pantalla del sistema: viven acá para que
 * el catálogo de componentes tenga con qué dibujarse. Todo lo demás lee de
 * Supabase.
 *
 * Estaban en `lib/fixtures.ts`, que la app entera importaba —- por eso una
 * pantalla podía mostrar un número que no venía de ningún lado. Ese archivo ya
 * no existe.
 */

import type { PuntoMensual } from "./dominio";

export const RESUMEN = {
  periodo: "Agosto 2026",
  periodoAnterior: "Julio 2026",

  valuacion: 1284500,
  valuacionAnterior: 1232745,
  valuacionDelta: 0.042,

  cabezas: 1847,
  cabezasAnterior: 1814,
  cabezasDelta: 0.018,

  prenez: 0.884,
  prenezAnterior: 0.857,
  prenezDelta: 0.031,

  ingresos: 111860,
  ingresosAnterior: 94320,
  ingresosDelta: 0.186,

  gastos: 15490,
  gastosAnterior: 13880,
  gastosDelta: 0.116,

  cobranzaVencida: 84300,
  cobranzaVencidaDias: 47,
} as const;

export const VENTAS = [
  {
    fecha: "2026-08-15",
    categoria: "Novillo",
    cabezas: 42,
    kilos: 17_640,
    precioPorKg: 2.18,
    total: 38_455,
    comprador: "Frigorífico Rioplatense",
  },
  {
    fecha: "2026-07-30",
    categoria: "Vaca de cría",
    cabezas: 28,
    kilos: 12_068,
    precioPorKg: 1.64,
    total: 19_792,
    comprador: "Consignataria Álvarez",
  },
  {
    fecha: "2026-07-11",
    categoria: "Novillito",
    cabezas: 35,
    kilos: 10_059,
    precioPorKg: 2.31,
    total: 23_236,
    comprador: "Frigorífico Rioplatense",
  },
  {
    fecha: "2026-06-22",
    categoria: "Ternero",
    cabezas: 64,
    kilos: 11_168,
    precioPorKg: 2.72,
    total: 30_377,
    comprador: "Remate Feria Villegas",
  },
  {
    fecha: "2026-05-28",
    categoria: "Vaquillona",
    cabezas: 31,
    kilos: 9_874,
    precioPorKg: 2.05,
    total: 20_242,
    comprador: "Consignataria Álvarez",
  },
  {
    fecha: "2026-05-09",
    categoria: "Novillo",
    cabezas: 38,
    kilos: 15_314,
    precioPorKg: 2.11,
    total: 32_312,
    comprador: "Frigorífico Rioplatense",
  },
  {
    fecha: "2026-04-17",
    categoria: "Vaca de cría",
    cabezas: 22,
    kilos: 9_486,
    precioPorKg: 1.58,
    total: 14_988,
    comprador: "Remate Feria Villegas",
  },
  {
    fecha: "2026-02-19",
    categoria: "Novillito",
    cabezas: 29,
    kilos: 8_334,
    precioPorKg: 2.27,
    total: 18_918,
    comprador: "Frigorífico Rioplatense",
  },
];

export const HISTORIA_MENSUAL: PuntoMensual[] = [
  { mes: "2026-01", patrimonio: 1_098_400, ingresos: 61_200, gastos: 12_640 },
  { mes: "2026-02", patrimonio: 1_124_900, ingresos: 48_700, gastos: 11_980 },
  { mes: "2026-03", patrimonio: 1_161_300, ingresos: 79_400, gastos: 15_210 },
  { mes: "2026-04", patrimonio: 1_178_050, ingresos: 52_100, gastos: 14_470 },
  { mes: "2026-05", patrimonio: 1_195_600, ingresos: 66_800, gastos: 18_930 },
  { mes: "2026-06", patrimonio: 1_214_200, ingresos: 88_150, gastos: 13_120 },
  { mes: "2026-07", patrimonio: 1_232_745, ingresos: 94_320, gastos: 13_880 },
  { mes: "2026-08", patrimonio: 1_284_500, ingresos: 111_860, gastos: 15_490 },
];

export const HISTORIA_ESCASA: PuntoMensual[] = HISTORIA_MENSUAL.slice(-2);

/**
 * Valor de la hacienda al cierre de cada trimestre.
 *
 * Un punto por trimestre y no por mes porque así se carga: el mes intermedio
 * sería interpolación dibujada como si fuera dato. `mes` guarda el mes de
 * cierre del trimestre para que el eje de tiempo siga siendo una fecha real.
 */
export type PuntoTrimestral = {
  /** Mes de cierre del trimestre, "YYYY-MM". */
  mes: string;
  /** Etiqueta corta del trimestre: "T3". */
  trimestre: string;
  /** Ejercicio al que pertenece: "2025/26". */
  ejercicio: string;
  hacienda: number;
};
