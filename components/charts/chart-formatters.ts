/**
 * Formatters de los gráficos.
 *
 * MODIFICADO respecto del registry de bklit, que los trae hardcodeados en
 * "en-US". Dos razones:
 *
 * 1. Locale. `intFmt` en en-US imprime "1,284,500" en los tooltips, justo al
 *    lado de una tabla que dice "1.284.500". Dos formatos del mismo número en
 *    la misma pantalla es exactamente lo que lib/format.ts existe para evitar.
 *
 * 2. Granularidad. El eje venía en `{ month: "short", day: "numeric" }` y
 *    mostraba "Jan 1, Feb 1, Mar 1": el día es ruido cuando la serie tiene un
 *    punto por mes, y sugiere que el dato es del día 1.
 *
 * Si más adelante entra una serie diaria, va a necesitar su propio formatter
 * en vez de volver este a día.
 */

const LOCALE = "es-AR";

/**
 * Eje X y tooltip de series mensuales: "ago 26".
 *
 * El año va en dos dígitos porque el eje descarta etiquetas que se solapan:
 * con "ago 2026" (~50px) y ocho meses en un gráfico de media pantalla, las
 * cullea a todas y el eje queda mudo.
 */
export const shortDateFmt = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  year: "2-digit",
});

/**
 * Título del tooltip. Venía como weekday + mes + día y mostraba "vie, 1 may":
 * el día de la semana y el número del día son ruido en una serie mensual, y
 * peor, sugieren que el dato corresponde a ese día puntual. Con un punto por
 * mes, el título correcto es el mes.
 *
 * Conserva el nombre original para no divergir del registry de bklit, que lo
 * importa así en tooltip/chart-tooltip.tsx.
 */
export const weekdayDateFmt = new Intl.DateTimeFormat(LOCALE, {
  month: "long",
  year: "numeric",
});

export const hmsTimeFmt = new Intl.DateTimeFormat(LOCALE, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

// `Intl.NumberFormat.prototype.format` is a bound getter — safe to extract.
export const intFmt = new Intl.NumberFormat(LOCALE).format;
