/**
 * Datos de ejemplo de La Media Luna.
 *
 * TODO HARDCODEADO — no hay una sola query acá. Existe para que el shell y
 * /design-system muestren lo mismo y para poder mirar la forma de las pantallas
 * antes de conectar Supabase.
 */

/**
 * El negocio, para lo que necesita un nombre: el login, el sidebar, la barra.
 * No es un campo —- son tres.
 */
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
   * De esas hectáreas, cuántas están dadas en arrendamiento a un tercero.
   *
   * Siguen siendo capital —- se prestan, no se pierden —- pero no sostienen
   * hacienda: las cifras de carga y de kilos por hectárea van sobre las
   * ganaderas, que son las que quedan.
   */
  hectareasArrendadas: number;
  /** USD por hectárea y por año que paga el arrendatario. */
  rentaPorHectarea: number | null;
  /**
   * El parámetro más sensible del sistema: entra en el capital contra el que
   * se mide TODO retorno, y cada campo vale distinto —- Don Pancho vale más
   * del doble por hectárea que La Media Luna. Por eso viaja con la fecha de la
   * tasación: un valor sin fecha no se puede discutir.
   */
  valorPorHectarea: number | null;
  tasadoAl: string | null;
};

export const CAMPOS: Campo[] = [
  {
    id: "don-pancho",
    nombre: "Don Pancho",
    ubicacion: null,
    hectareas: 890,
    hectareasArrendadas: 0,
    rentaPorHectarea: null,
    valorPorHectarea: 900,
    tasadoAl: "2026-03-31",
  },
  {
    id: "la-media-luna",
    nombre: "La Media Luna",
    ubicacion: "Tostado, Santa Fé",
    hectareas: 920,
    // Falta el dato: cuántas hectáreas están arrendadas y a cuánto. Mientras
    // sea 0, la superficie ganadera sale más grande de lo real.
    hectareasArrendadas: 0,
    rentaPorHectarea: null,
    valorPorHectarea: 400,
    tasadoAl: "2026-03-31",
  },
];

/* --------------------------------------------------------------- ejercicio */

/**
 * El período del negocio es el ejercicio ganadero (julio a junio), no el mes
 * ni el año calendario: cierra después de la zafra de terneros.
 *
 * Los datos se cargan una vez por trimestre, así que `cerradoAl` no es un
 * detalle de auditoría — es lo primero que hay que mostrar. Un número sin su
 * fecha se lee como "hoy" y casi nunca lo es.
 */
export const EJERCICIO = {
  etiqueta: "2025/26",
  desde: "2025-07-01",
  hasta: "2026-06-30",
  cerrado: true,
  cerradoAl: "2026-06-30",
  proximoCierre: "2026-09-30",
} as const;

export const EJERCICIOS = [
  "2025/26",
  "2024/25",
  "2023/24",
  "2022/23",
  "2021/22",
] as const;

/**
 * Resultado del ejercicio, en las tres piezas que lo componen.
 *
 * `variacionHacienda` es la que no se puede omitir: con ventas esporádicas,
 * medir solo la caja hace parecer malo un ejercicio en el que el campo
 * produjo. La hacienda que quedó en el potrero también es resultado.
 */
export const RESULTADO_EJERCICIO = {
  ventas: 219_202,
  /** SOLO gasto operativo: lo que cuesta producir carne. Sin retiros. */
  gastos: 165_200,
  /**
   * Lo que salió del campo para la familia SIN contraprestación: el
   * departamento. No es gasto del negocio, es distribución del dueño —- va
   * DEBAJO del resultado de la operación. Sumarlo arriba hace parecer mal
   * productor a un campo que produce bien y esconde adónde se fue la plata.
   *
   * El sueldo de dirección NO está acá: se paga por administrar el campo, y ese
   * trabajo habría que pagarlo igual con un administrador contratado. Es gasto
   * operativo fijo. Ponerlo en retiros infla la rentabilidad de la operación
   * justo en la cifra que el Inversor compara contra otra inversión.
   */
  retiros: 13_200,
  /**
   * Valor del campo al inicio del ejercicio, a la tasación de entonces.
   *
   * Sin este número no se puede separar cuánto rindió la GESTIÓN de cuánto se
   * apreció la tierra sola. Y esa separación es la primera que hace alguien que
   * manejó carteras: la apreciación del activo la tenés sin hacer nada, no
   * requiere que nadie críe una vaca.
   */
  valorCampoInicial: 1_106_000,
  haciendaInicial: 1_042_300,
  haciendaFinal: 1_284_500,
  kilosVendidos: 101_853,
  cabezasVendidas: 336,
  /** Resultado del ejercicio anterior, para la variación. */
  resultadoAnterior: 204_780,
  ventasAnterior: 184_820,
  gastosAnterior: 155_500,
  retirosAnterior: 11_400,
} as const;

/** Retorno sobre el capital invertido, por ejercicio cerrado. */
export const RETORNO_POR_EJERCICIO = [
  { ejercicio: "2021/22", retorno: 0.031 },
  { ejercicio: "2022/23", retorno: 0.038 },
  { ejercicio: "2023/24", retorno: 0.024 },
  { ejercicio: "2024/25", retorno: 0.033 },
  { ejercicio: "2025/26", retorno: 0.045 },
] as const;

/** Gasto del ejercicio por rubro, de mayor a menor. */
export const GASTOS_POR_RUBRO = [
  { rubro: "Personal", monto: 61_400 },
  { rubro: "Alimentación", monto: 32_100 },
  { rubro: "Veterinario", monto: 19_600 },
  { rubro: "Mantenimiento", monto: 16_800 },
  { rubro: "Combustible", monto: 12_800 },
  { rubro: "Otros", monto: 35_700 },
] as const;

/** Precio efectivamente logrado por categoría en el ejercicio. */
export const PRECIO_REALIZADO = [
  { categoria: "Ternero", usdPorKg: 2.72, kilos: 11_168 },
  { categoria: "Ternera", usdPorKg: 2.64, kilos: 7_910 },
  { categoria: "Novillito", usdPorKg: 2.29, kilos: 18_393 },
  { categoria: "Novillo", usdPorKg: 2.15, kilos: 32_954 },
  { categoria: "Vaquillona", usdPorKg: 2.05, kilos: 9_874 },
  { categoria: "Vaca de cría", usdPorKg: 1.61, kilos: 21_554 },
] as const;

/** Cobranza vencida y de quién depende el negocio. */
export const EXPOSICION = {
  cobranzaVencida: 84_300,
  diasVencida: 47,
  compradorPrincipal: "Frigorífico Rioplatense",
  ventasDelPrincipal: 112_921,
  operacionesDelPrincipal: 4,
  operacionesTotales: 9,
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

/**
 * Lo que rinde una hectárea alquilada en la zona, por año.
 *
 * Es la vara contra la que se mide el margen bruto por hectárea: si producir no
 * le gana a alquilar, la respuesta correcta puede ser no producir.
 *
 * VALOR A CONFIRMAR. 35 USD/ha/año es una referencia de zona marginal —- del
 * orden del 4% del valor de la tierra acá —- y está para que la comparación
 * exista desde el primer día. Se edita en Configuración; el número real lo sabe
 * quien alquila en la zona.
 */
export const RENTA_REFERENCIA_USD_HA = 35;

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
} as const;

/* ---------------------------------------------------------------- hacienda */

export const STOCK = [
  {
    categoria: "Vaca de cría",
    cabezas: 612,
    pesoPromedio: 431.2,
    potrero: "Costa del Arroyo",
  },
  {
    categoria: "Vaquillona",
    cabezas: 284,
    pesoPromedio: 318.6,
    potrero: "La Loma",
  },
  {
    categoria: "Novillo",
    cabezas: 341,
    pesoPromedio: 402.9,
    potrero: "El Bajo",
  },
  {
    categoria: "Novillito",
    cabezas: 196,
    pesoPromedio: 287.4,
    potrero: "El Bajo",
  },
  {
    categoria: "Ternero",
    cabezas: 218,
    pesoPromedio: 174.5,
    potrero: "La Loma",
  },
  {
    categoria: "Ternera",
    cabezas: 182,
    pesoPromedio: 168.3,
    potrero: "La Loma",
  },
  { categoria: "Toro", cabezas: 14, pesoPromedio: 682.0, potrero: "El Monte" },
] as const;

export const MOVIMIENTOS = [
  {
    fecha: "2026-08-19",
    tipo: "Nacimiento",
    categoria: "Ternero",
    cantidad: 23,
    potrero: "La Loma",
  },
  {
    fecha: "2026-08-18",
    tipo: "Traslado",
    categoria: "Novillo",
    cantidad: 60,
    potrero: "El Bajo → El Monte",
  },
  {
    fecha: "2026-08-17",
    tipo: "Muerte",
    categoria: "Vaca de cría",
    cantidad: -2,
    potrero: "Costa del Arroyo",
  },
  {
    fecha: "2026-08-15",
    tipo: "Venta",
    categoria: "Novillo",
    cantidad: -42,
    potrero: "El Bajo",
  },
  {
    fecha: "2026-08-12",
    tipo: "Compra",
    categoria: "Vaquillona",
    cantidad: 18,
    potrero: "La Loma",
  },
  {
    fecha: "2026-08-08",
    tipo: "Nacimiento",
    categoria: "Ternera",
    cantidad: 19,
    potrero: "Costa del Arroyo",
  },
  {
    fecha: "2026-08-04",
    tipo: "Traslado",
    categoria: "Vaca de cría",
    cantidad: 85,
    potrero: "Costa del Arroyo → La Loma",
  },
  {
    fecha: "2026-07-29",
    tipo: "Muerte",
    categoria: "Ternero",
    cantidad: -3,
    potrero: "La Loma",
  },
  {
    fecha: "2026-07-24",
    tipo: "Venta",
    categoria: "Vaca de cría",
    cantidad: -28,
    potrero: "Costa del Arroyo",
  },
  {
    fecha: "2026-07-15",
    tipo: "Ajuste",
    categoria: "Novillito",
    cantidad: -4,
    potrero: "El Bajo",
  },
  {
    fecha: "2026-07-02",
    tipo: "Nacimiento",
    categoria: "Ternero",
    cantidad: 31,
    potrero: "El Monte",
  },
  {
    fecha: "2026-06-21",
    tipo: "Traslado",
    categoria: "Novillito",
    cantidad: 44,
    potrero: "El Monte → El Bajo",
  },
];

export const PRENEZ = [
  {
    fecha: "2026-07-28",
    lote: "Vacas CUT 1",
    diagnosticadas: 318,
    prenadas: 289,
  },
  {
    fecha: "2026-07-28",
    lote: "Vacas CUT 2",
    diagnosticadas: 294,
    prenadas: 254,
  },
  {
    fecha: "2026-07-21",
    lote: "Vaquillonas",
    diagnosticadas: 284,
    prenadas: 251,
  },
] as const;

export const DESTETE = [
  { fecha: "2026-03-21", lote: "Lote 4", terneros: 137, pesoPromedio: 169.8 },
  { fecha: "2026-03-14", lote: "Lote 3", terneros: 214, pesoPromedio: 178.6 },
  { fecha: "2026-03-07", lote: "Lote 2", terneros: 186, pesoPromedio: 171.2 },
  { fecha: "2026-02-28", lote: "Lote 1", terneros: 198, pesoPromedio: 183.4 },
] as const;

/**
 * Los nacimientos de la campaña, por lote.
 *
 * Es el eslabón que faltaba entre el tacto y el destete. Sin parición, la
 * caída de preñez a destete es un solo salto y no se puede saber si el ternero
 * se perdió antes de nacer o después —- que son dos problemas distintos, con
 * dos soluciones distintas.
 */
export const PARICION = [
  { lote: "Vacas CUT 1", nacidos: 276 },
  { lote: "Vacas CUT 2", nacidos: 241 },
  { lote: "Vaquillonas", nacidos: 235 },
] as const;

/* ------------------------------------------------------------- operaciones */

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
    fecha: "2026-03-30",
    categoria: "Ternera",
    cabezas: 47,
    kilos: 7_910,
    precioPorKg: 2.64,
    total: 20_882,
    comprador: "Consignataria Álvarez",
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

export const COMPRAS = [
  {
    fecha: "2026-08-12",
    categoria: "Vaquillona",
    cabezas: 18,
    kilos: 5_735,
    precioPorKg: 2.26,
    total: 12_961,
    vendedor: "Cabaña El Ombú",
  },
  {
    fecha: "2026-05-04",
    categoria: "Toro",
    cabezas: 2,
    kilos: 1_364,
    precioPorKg: 4.1,
    total: 5_592,
    vendedor: "Cabaña San Isidro",
  },
];

export const COBRANZAS = [
  {
    venta: "Novillo · 15/08",
    comprador: "Frigorífico Rioplatense",
    total: 38_455,
    cobrado: 0,
    diasVencida: 47,
  },
  {
    venta: "Vaca de cría · 30/07",
    comprador: "Consignataria Álvarez",
    total: 19_792,
    cobrado: 19_792,
    diasVencida: 0,
  },
  {
    venta: "Novillito · 11/07",
    comprador: "Frigorífico Rioplatense",
    total: 23_236,
    cobrado: 12_000,
    diasVencida: 12,
  },
  {
    venta: "Ternero · 22/06",
    comprador: "Remate Feria Villegas",
    total: 30_377,
    cobrado: 30_377,
    diasVencida: 0,
  },
];

/**
 * Los rubros de gasto, con las dos cosas que hay que saber de cada uno: si es
 * fijo o variable, y si es gasto del negocio o retiro del dueño.
 *
 * La naturaleza vive en el rubro y no en cada gasto porque no cambia:
 * "Departamento" es retiro siempre; "Sueldo dirección" es operativo siempre,
 * porque paga trabajo hecho para el campo.
 */
export const RUBROS_GASTO = [
  { nombre: "Sanidad", tipo: "Variable", naturaleza: "operativo" },
  { nombre: "Alimentación", tipo: "Variable", naturaleza: "operativo" },
  { nombre: "Combustible", tipo: "Variable", naturaleza: "operativo" },
  { nombre: "Personal", tipo: "Fijo", naturaleza: "operativo" },
  { nombre: "Mantenimiento", tipo: "Fijo", naturaleza: "operativo" },
  { nombre: "Departamento", tipo: "Fijo", naturaleza: "retiro" },
  { nombre: "Sueldo dirección", tipo: "Fijo", naturaleza: "operativo" },
] as const;

/**
 * El gasto se parte en fijo y variable porque son dos preguntas distintas: el
 * fijo corre aunque no se venda una sola cabeza —- es el piso que el
 * establecimiento tiene que cubrir todos los meses —- y el variable sigue al
 * rodeo. Un total sin esa apertura no dice cuánto aguanta un año malo.
 */
export const GASTOS = [
  {
    fecha: "2026-08-16",
    categoria: "Sanidad",
    naturaleza: "operativo",
    tipo: "Variable",
    descripcion: "Vacunación aftosa",
    monto: 1_240,
  },
  {
    fecha: "2026-08-09",
    categoria: "Alimentación",
    naturaleza: "operativo",
    tipo: "Variable",
    descripcion: "Rollos de alfalfa",
    monto: 3_850,
  },
  {
    fecha: "2026-08-02",
    categoria: "Personal",
    naturaleza: "operativo",
    tipo: "Fijo",
    descripcion: "Sueldos agosto",
    monto: 6_400,
  },
  {
    fecha: "2026-07-28",
    categoria: "Combustible",
    naturaleza: "operativo",
    tipo: "Variable",
    descripcion: "Gasoil camioneta y tractor",
    monto: 1_690,
  },
  {
    fecha: "2026-07-19",
    categoria: "Mantenimiento",
    naturaleza: "operativo",
    tipo: "Fijo",
    descripcion: "Alambrado Costa del Arroyo",
    monto: 2_310,
  },
  {
    fecha: "2026-07-11",
    categoria: "Sanidad",
    naturaleza: "operativo",
    tipo: "Variable",
    descripcion: "Antiparasitario rodeo general",
    monto: 980,
  },
  {
    fecha: "2026-07-03",
    categoria: "Personal",
    naturaleza: "operativo",
    tipo: "Fijo",
    descripcion: "Sueldos julio",
    monto: 6_400,
  },
  {
    fecha: "2026-06-26",
    categoria: "Alimentación",
    naturaleza: "operativo",
    tipo: "Variable",
    descripcion: "Balanceado terneros",
    monto: 2_740,
  },
  {
    fecha: "2026-06-14",
    categoria: "Combustible",
    naturaleza: "operativo",
    tipo: "Variable",
    descripcion: "Gasoil",
    monto: 1_420,
  },
  {
    fecha: "2026-06-05",
    categoria: "Mantenimiento",
    naturaleza: "operativo",
    tipo: "Fijo",
    descripcion: "Bomba del molino",
    monto: 1_180,
  },
  {
    fecha: "2026-05-22",
    categoria: "Sanidad",
    naturaleza: "operativo",
    tipo: "Variable",
    descripcion: "Vacunación brucelosis",
    monto: 1_560,
  },
  {
    fecha: "2026-08-05",
    categoria: "Departamento",
    naturaleza: "retiro",
    tipo: "Fijo",
    descripcion: "Expensas y alquiler del departamento",
    monto: 1_100,
  },
  {
    fecha: "2026-08-02",
    categoria: "Sueldo dirección",
    naturaleza: "operativo",
    tipo: "Fijo",
    descripcion: "Sueldo de dirección de agosto",
    monto: 2_400,
  },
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

export const HACIENDA_TRIMESTRAL: PuntoTrimestral[] = [
  { mes: "2024-09", trimestre: "T1", ejercicio: "2024/25", hacienda: 902_400 },
  { mes: "2024-12", trimestre: "T2", ejercicio: "2024/25", hacienda: 938_900 },
  { mes: "2025-03", trimestre: "T3", ejercicio: "2024/25", hacienda: 975_300 },
  {
    mes: "2025-06",
    trimestre: "T4",
    ejercicio: "2024/25",
    hacienda: 1_042_300,
  },
  {
    mes: "2025-09",
    trimestre: "T1",
    ejercicio: "2025/26",
    hacienda: 1_098_400,
  },
  {
    mes: "2025-12",
    trimestre: "T2",
    ejercicio: "2025/26",
    hacienda: 1_161_300,
  },
  {
    mes: "2026-03",
    trimestre: "T3",
    ejercicio: "2025/26",
    hacienda: 1_214_200,
  },
  {
    mes: "2026-06",
    trimestre: "T4",
    ejercicio: "2025/26",
    hacienda: 1_284_500,
  },
];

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
