/**
 * Formateo numérico es-AR: punto de miles, coma decimal.
 *
 * Un solo lugar para toda la app. Si un número se formatea en otro lado, es un
 * bug: dos formatos distintos en la misma columna es exactamente lo que hace
 * ilegible una tabla de plata.
 *
 * No se usa `style: "currency"` de Intl a propósito. Con `currencyDisplay:
 * "code"` produce "USD 1.284.500" pero mete un espacio duro (U+00A0) entre el
 * código y la cifra, que abre un hueco raro en las celdas. Se arma a mano con
 * el formateador decimal y un espacio común.
 */

const LOCALE = "es-AR";

function decimal(value: number, min: number, max: number): string {
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: min,
    maximumFractionDigits: max,
  }).format(value);
}

export type MoneyOptions = {
  /** Decimales a mostrar. Por defecto 0: la valuación de un ganado no lleva centavos. */
  decimals?: number;
  /** Antepone el signo en positivos. Para variaciones ("+USD 12.400"). */
  signed?: boolean;
};

/** `formatUSD(1284500)` -> `"USD 1.284.500"` */
export function formatUSD(value: number, options: MoneyOptions = {}): string {
  const { decimals = 0, signed = false } = options;
  const sign = signed && value > 0 ? "+" : "";
  return `${sign}USD ${decimal(value, decimals, decimals)}`;
}

/** Cabezas: siempre entero. `formatHead(1847)` -> `"1.847"` */
export function formatHead(value: number): string {
  return decimal(value, 0, 0);
}

/**
 * Kilos. Un decimal por defecto, que es lo que tiene sentido en un peso
 * promedio por animal. En un total pasale `decimals: 0`: "17.640,0 kg" no
 * agrega precisión, agrega ruido en una columna de miles.
 */
export function formatKg(
  value: number,
  options: { unit?: boolean; decimals?: number } = {},
): string {
  const { unit = true, decimals = 1 } = options;
  const n = decimal(value, decimals, decimals);
  return unit ? `${n} kg` : n;
}

/** `formatARS(1284500)` -> `"$ 1.284.500"` */
export function formatARS(value: number, options: MoneyOptions = {}): string {
  const { decimals = 0, signed = false } = options;
  const sign = signed && value > 0 ? "+" : "";
  return `${sign}$ ${decimal(value, decimals, decimals)}`;
}

/**
 * Plata en la moneda que se esté mirando.
 *
 * Recibe el valor YA convertido: convertir es tarea de la capa de moneda, que
 * es la única que conoce la cotización. Acá solo se elige el símbolo.
 */
export function formatMoneda(
  value: number,
  moneda: "ARS" | "USD",
  options: MoneyOptions = {},
): string {
  return moneda === "ARS"
    ? formatARS(value, options)
    : formatUSD(value, options);
}

/** Precio por kilo, cuatro decimales de tolerancia pero se muestran dos. */
export function formatPricePerKg(value: number): string {
  return `USD ${decimal(value, 2, 2)}/kg`;
}

/**
 * Precio por kilo en la moneda que se esté mirando.
 *
 * En pesos se muestra sin decimales: "$ 3.325/kg" se lee de un vistazo y
 * "$ 3.325,50/kg" no agrega nada sobre una tropa de 17 toneladas.
 */
export function formatPrecioPorKg(
  value: number,
  moneda: "ARS" | "USD",
): string {
  return moneda === "ARS"
    ? `$ ${decimal(value, 0, 0)}/kg`
    : `USD ${decimal(value, 2, 2)}/kg`;
}

/**
 * Porcentaje desde una fracción. `formatPercent(0.884)` -> `"88,4%"`
 * Ojo: recibe 0–1, no 0–100.
 */
export function formatPercent(fraction: number, decimals = 1): string {
  return `${decimal(fraction * 100, decimals, decimals)}%`;
}

/** Variación relativa con signo. `formatDelta(0.042)` -> `"+4,2%"` */
export function formatDelta(fraction: number, decimals = 1): string {
  const sign = fraction > 0 ? "+" : "";
  return `${sign}${decimal(fraction * 100, decimals, decimals)}%`;
}

/** Fecha corta. `formatDate("2026-08-14")` -> `"14/08/2026"` */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Días vencidos, en palabras cortas. Para cobranza. */
export function formatOverdue(days: number): string {
  if (days <= 0) return "Al día";
  if (days === 1) return "Vencida hace 1 día";
  return `Vencida hace ${decimal(days, 0, 0)} días`;
}
