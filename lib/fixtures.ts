/**
 * Datos de ejemplo de La Media Luna.
 *
 * TODO HARDCODEADO — no hay una sola query acá. Existe para que el shell y
 * /design-system muestren lo mismo y para poder mirar la forma de las pantallas
 * antes de conectar Supabase.
 */

export const ESTABLECIMIENTO = {
  nombre: "La Media Luna",
  ubicacion: "Gral. Villegas, Buenos Aires",
  hectareas: 1240,
} as const;

export const CATEGORIAS = [
  "Vaca de cría",
  "Vaquillona",
  "Novillo",
  "Novillito",
  "Ternero",
  "Ternera",
  "Toro",
] as const;

export const POTREROS = [
  { nombre: "La Loma", hectareas: 310 },
  { nombre: "El Bajo", hectareas: 265 },
  { nombre: "Costa del Arroyo", hectareas: 420 },
  { nombre: "El Monte", hectareas: 245 },
] as const;

/* --------------------------------------------------------------- dashboard */

/**
 * El Inversor no lee un número suelto: lee el número contra el período
 * anterior. Cada métrica viaja con su valor previo y su variación.
 */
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

  tipoCambio: 1187.5,
  tipoCambioFecha: "2026-08-19",
} as const;

/* ---------------------------------------------------------------- hacienda */

export const STOCK = [
  { categoria: "Vaca de cría", cabezas: 612, pesoPromedio: 431.2, potrero: "Costa del Arroyo" },
  { categoria: "Vaquillona", cabezas: 284, pesoPromedio: 318.6, potrero: "La Loma" },
  { categoria: "Novillo", cabezas: 341, pesoPromedio: 402.9, potrero: "El Bajo" },
  { categoria: "Novillito", cabezas: 196, pesoPromedio: 287.4, potrero: "El Bajo" },
  { categoria: "Ternero", cabezas: 218, pesoPromedio: 174.5, potrero: "La Loma" },
  { categoria: "Ternera", cabezas: 182, pesoPromedio: 168.3, potrero: "La Loma" },
  { categoria: "Toro", cabezas: 14, pesoPromedio: 682.0, potrero: "El Monte" },
] as const;

export const MOVIMIENTOS = [
  { fecha: "2026-08-19", tipo: "Nacimiento", categoria: "Ternero", cantidad: 23, potrero: "La Loma" },
  { fecha: "2026-08-18", tipo: "Traslado", categoria: "Novillo", cantidad: 60, potrero: "El Bajo → El Monte" },
  { fecha: "2026-08-17", tipo: "Muerte", categoria: "Vaca de cría", cantidad: -2, potrero: "Costa del Arroyo" },
  { fecha: "2026-08-15", tipo: "Venta", categoria: "Novillo", cantidad: -42, potrero: "El Bajo" },
  { fecha: "2026-08-12", tipo: "Compra", categoria: "Vaquillona", cantidad: 18, potrero: "La Loma" },
  { fecha: "2026-08-08", tipo: "Nacimiento", categoria: "Ternera", cantidad: 19, potrero: "Costa del Arroyo" },
  { fecha: "2026-08-04", tipo: "Traslado", categoria: "Vaca de cría", cantidad: 85, potrero: "Costa del Arroyo → La Loma" },
  { fecha: "2026-07-29", tipo: "Muerte", categoria: "Ternero", cantidad: -3, potrero: "La Loma" },
  { fecha: "2026-07-24", tipo: "Venta", categoria: "Vaca de cría", cantidad: -28, potrero: "Costa del Arroyo" },
  { fecha: "2026-07-15", tipo: "Ajuste", categoria: "Novillito", cantidad: -4, potrero: "El Bajo" },
  { fecha: "2026-07-02", tipo: "Nacimiento", categoria: "Ternero", cantidad: 31, potrero: "El Monte" },
  { fecha: "2026-06-21", tipo: "Traslado", categoria: "Novillito", cantidad: 44, potrero: "El Monte → El Bajo" },
];

export const PRENEZ = [
  { fecha: "2026-07-28", lote: "Vacas CUT 1", diagnosticadas: 318, prenadas: 289 },
  { fecha: "2026-07-28", lote: "Vacas CUT 2", diagnosticadas: 294, prenadas: 254 },
  { fecha: "2026-07-21", lote: "Vaquillonas", diagnosticadas: 284, prenadas: 251 },
] as const;

export const DESTETE = [
  { fecha: "2026-03-14", lote: "Lote 3", terneros: 214, pesoPromedio: 178.6 },
  { fecha: "2026-03-07", lote: "Lote 2", terneros: 186, pesoPromedio: 171.2 },
  { fecha: "2026-02-28", lote: "Lote 1", terneros: 198, pesoPromedio: 183.4 },
] as const;

/* ------------------------------------------------------------- operaciones */

export const VENTAS = [
  { fecha: "2026-08-15", categoria: "Novillo", cabezas: 42, kilos: 17_640, precioPorKg: 2.18, total: 38_455, comprador: "Frigorífico Rioplatense" },
  { fecha: "2026-07-30", categoria: "Vaca de cría", cabezas: 28, kilos: 12_068, precioPorKg: 1.64, total: 19_792, comprador: "Consignataria Álvarez" },
  { fecha: "2026-07-11", categoria: "Novillito", cabezas: 35, kilos: 10_059, precioPorKg: 2.31, total: 23_236, comprador: "Frigorífico Rioplatense" },
  { fecha: "2026-06-22", categoria: "Ternero", cabezas: 64, kilos: 11_168, precioPorKg: 2.72, total: 30_377, comprador: "Remate Feria Villegas" },
  { fecha: "2026-05-28", categoria: "Vaquillona", cabezas: 31, kilos: 9_874, precioPorKg: 2.05, total: 20_242, comprador: "Consignataria Álvarez" },
  { fecha: "2026-05-09", categoria: "Novillo", cabezas: 38, kilos: 15_314, precioPorKg: 2.11, total: 32_312, comprador: "Frigorífico Rioplatense" },
  { fecha: "2026-04-17", categoria: "Vaca de cría", cabezas: 22, kilos: 9_486, precioPorKg: 1.58, total: 14_988, comprador: "Remate Feria Villegas" },
  { fecha: "2026-03-30", categoria: "Ternera", cabezas: 47, kilos: 7_910, precioPorKg: 2.64, total: 20_882, comprador: "Consignataria Álvarez" },
  { fecha: "2026-02-19", categoria: "Novillito", cabezas: 29, kilos: 8_334, precioPorKg: 2.27, total: 18_918, comprador: "Frigorífico Rioplatense" },
];

export const COMPRAS = [
  { fecha: "2026-08-12", categoria: "Vaquillona", cabezas: 18, kilos: 5_735, precioPorKg: 2.26, total: 12_961, vendedor: "Cabaña El Ombú" },
  { fecha: "2026-05-04", categoria: "Toro", cabezas: 2, kilos: 1_364, precioPorKg: 4.10, total: 5_592, vendedor: "Cabaña San Isidro" },
];

export const COBRANZAS = [
  { venta: "Novillo · 15/08", comprador: "Frigorífico Rioplatense", total: 38_455, cobrado: 0, diasVencida: 47 },
  { venta: "Vaca de cría · 30/07", comprador: "Consignataria Álvarez", total: 19_792, cobrado: 19_792, diasVencida: 0 },
  { venta: "Novillito · 11/07", comprador: "Frigorífico Rioplatense", total: 23_236, cobrado: 12_000, diasVencida: 12 },
  { venta: "Ternero · 22/06", comprador: "Remate Feria Villegas", total: 30_377, cobrado: 30_377, diasVencida: 0 },
];

export const GASTOS = [
  { fecha: "2026-08-16", categoria: "Sanidad", descripcion: "Vacunación aftosa", monto: 1_240 },
  { fecha: "2026-08-09", categoria: "Alimentación", descripcion: "Rollos de alfalfa", monto: 3_850 },
  { fecha: "2026-08-02", categoria: "Personal", descripcion: "Sueldos agosto", monto: 6_400 },
  { fecha: "2026-07-28", categoria: "Combustible", descripcion: "Gasoil camioneta y tractor", monto: 1_690 },
  { fecha: "2026-07-19", categoria: "Mantenimiento", descripcion: "Alambrado Costa del Arroyo", monto: 2_310 },
  { fecha: "2026-07-11", categoria: "Sanidad", descripcion: "Antiparasitario rodeo general", monto: 980 },
  { fecha: "2026-07-03", categoria: "Personal", descripcion: "Sueldos julio", monto: 6_400 },
  { fecha: "2026-06-26", categoria: "Alimentación", descripcion: "Balanceado terneros", monto: 2_740 },
  { fecha: "2026-06-14", categoria: "Combustible", descripcion: "Gasoil", monto: 1_420 },
  { fecha: "2026-06-05", categoria: "Mantenimiento", descripcion: "Bomba del molino", monto: 1_180 },
  { fecha: "2026-05-22", categoria: "Sanidad", descripcion: "Vacunación brucelosis", monto: 1_560 },
];


/* ------------------------------------------------------------ series ------ */

/**
 * Las operaciones se cargan UNA VEZ POR MES. Al principio hay dos o tres
 * puntos, y un gráfico con dos puntos miente: dibuja una tendencia que no
 * existe. Por debajo de este umbral se muestra la comparación contra el
 * período anterior en vez del gráfico.
 */
export const MESES_MINIMOS_PARA_GRAFICO = 3;

export type PuntoMensual = {
  mes: string;
  patrimonio: number;
  ingresos: number;
  gastos: number;
};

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

/** Los mismos datos recién arrancado el sistema: dos meses, sin gráfico. */
export const HISTORIA_ESCASA: PuntoMensual[] = HISTORIA_MENSUAL.slice(-2);

export const PERIODOS = [
  "Agosto 2026",
  "Julio 2026",
  "Junio 2026",
  "Mayo 2026",
  "Abril 2026",
  "Marzo 2026",
  "Febrero 2026",
  "Enero 2026",
] as const;
