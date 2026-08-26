/**
 * CSV a mano, sin dependencias.
 *
 * Dos decisiones que vienen de cómo exporta Excel en español:
 *
 *   - El separador se detecta por fila de encabezados. Excel en es-AR escribe
 *     `;` porque la coma ya es el decimal; el mismo archivo abierto en Sheets
 *     sale con `,`. Adivinar mal parte todas las filas en una sola columna.
 *   - Los números aceptan coma decimal y punto de miles: "1.234,56" y "1234.56"
 *     son el mismo número. Pedirle al Administrador que reformatee la planilla
 *     es pedirle que no la use.
 */

export type FilaCSV = Record<string, string>;

function detectarSeparador(encabezado: string): string {
  const candidatos = [";", ",", "\t"];
  return (
    candidatos
      .map((sep) => ({ sep, n: partirLinea(encabezado, sep).length }))
      .sort((a, b) => b.n - a.n)[0]?.sep ?? ","
  );
}

/** Parte una línea respetando comillas dobles y `""` como comilla escapada. */
function partirLinea(linea: string, sep: string): string[] {
  const celdas: string[] = [];
  let actual = "";
  let entreComillas = false;

  for (let i = 0; i < linea.length; i++) {
    const c = linea[i];
    if (entreComillas) {
      if (c === '"' && linea[i + 1] === '"') {
        actual += '"';
        i++;
      } else if (c === '"') {
        entreComillas = false;
      } else {
        actual += c;
      }
    } else if (c === '"') {
      entreComillas = true;
    } else if (c === sep) {
      celdas.push(actual);
      actual = "";
    } else {
      actual += c;
    }
  }
  celdas.push(actual);
  return celdas.map((s) => s.trim());
}

/**
 * Parte el texto en líneas sin romper las que traen un salto adentro de
 * comillas —- una descripción de gasto con Enter en el medio es normal.
 */
function partirLineas(texto: string): string[] {
  const lineas: string[] = [];
  let actual = "";
  let entreComillas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === '"') entreComillas = !entreComillas;
    if (!entreComillas && (c === "\n" || c === "\r")) {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      lineas.push(actual);
      actual = "";
    } else {
      actual += c;
    }
  }
  if (actual !== "") lineas.push(actual);
  return lineas.filter((l) => l.trim() !== "");
}

export function parsearCSV(texto: string): {
  encabezados: string[];
  filas: FilaCSV[];
} {
  // El BOM que mete Excel al guardar como CSV UTF-8 se pega al primer
  // encabezado y lo vuelve irreconocible.
  const limpio = texto.replace(/^﻿/, "");
  const lineas = partirLineas(limpio);
  if (lineas.length === 0) return { encabezados: [], filas: [] };

  const sep = detectarSeparador(lineas[0]);
  const encabezados = partirLinea(lineas[0], sep);

  const filas = lineas.slice(1).map((linea) => {
    const celdas = partirLinea(linea, sep);
    return Object.fromEntries(
      encabezados.map((h, i) => [h, celdas[i] ?? ""]),
    ) as FilaCSV;
  });

  return { encabezados, filas };
}

/** Arma un CSV con el separador de Excel en español y BOM, para que abra bien. */
export function generarCSV(encabezados: string[], filas: string[][]): string {
  const escapar = (v: string) =>
    /[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  const lineas = [encabezados, ...filas].map((f) => f.map(escapar).join(";"));
  return `﻿${lineas.join("\r\n")}\r\n`;
}

/** "1.234,56", "1234.56" y "1 234" son todos números. Devuelve NaN si no. */
export function aNumero(valor: string): number {
  const limpio = valor.replace(/\s/g, "");
  if (limpio === "") return NaN;

  const tieneComa = limpio.includes(",");
  const tienePunto = limpio.includes(".");

  let normalizado = limpio;
  if (tieneComa && tienePunto) {
    // El último separador que aparece es el decimal.
    normalizado =
      limpio.lastIndexOf(",") > limpio.lastIndexOf(".")
        ? limpio.replace(/\./g, "").replace(",", ".")
        : limpio.replace(/,/g, "");
  } else if (tieneComa) {
    normalizado = limpio.replace(",", ".");
  }

  return Number(normalizado);
}

/**
 * Acepta 2026-08-16, 16/08/2026 y 16-08-2026, y devuelve siempre ISO.
 * Cadena vacía si no es una fecha —- quien llama decide si eso es un error.
 */
export function aFechaISO(valor: string): string {
  const v = valor.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (iso) return v;

  const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(v);
  if (local) {
    const [, d, m, a] = local;
    return `${a}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  return "";
}
