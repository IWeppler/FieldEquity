/**
 * Búsqueda, filtros y paginación de una tabla, leídos de la URL.
 *
 * Vive acá y no en cada página para que las nueve tablas se comporten igual:
 * el mismo nombre de parámetro, el mismo tamaño de página, la misma forma de
 * buscar sin acentos ni mayúsculas.
 *
 * Hoy corta un array de fixtures. Cuando los datos vengan de Supabase, lo que
 * cambia es el cuerpo de esta función — `.ilike()` y `.range()` — no las nueve
 * páginas que la llaman.
 */

export const FILAS_POR_PAGINA = 5;

export type ParamsTabla = {
  [key: string]: string | string[] | undefined;
};

export type OpcionesTabla<T> = {
  /** Campos donde busca el searchbar. */
  buscarEn?: (row: T) => (string | number | null | undefined)[];
  /** Filtros exactos: la clave en la URL y de dónde sale el valor de la fila. */
  filtros?: { key: string; valor: (row: T) => string }[];
  porPagina?: number;
  claveBusqueda?: string;
  clavePagina?: string;
};

export type ResultadoTabla<T> = {
  filas: T[];
  /** Total DESPUÉS de filtrar: es lo que tiene que contar la paginación. */
  total: number;
  pagina: number;
  porPagina: number;
};

function leer(params: ParamsTabla, key: string): string {
  const v = params[key];
  const s = Array.isArray(v) ? v[0] : v;
  return (s ?? "").trim();
}

/**
 * Normaliza para comparar: sin acentos, sin mayúsculas.
 * Buscar "alvarez" tiene que encontrar "Álvarez", que es como está cargado.
 */
function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function filtrarYPaginar<T>(
  rows: readonly T[],
  params: ParamsTabla,
  opciones: OpcionesTabla<T> = {},
): ResultadoTabla<T> {
  const {
    buscarEn,
    filtros = [],
    porPagina = FILAS_POR_PAGINA,
    claveBusqueda = "q",
    clavePagina = "pagina",
  } = opciones;

  let filas = [...rows];

  const q = leer(params, claveBusqueda);
  if (q && buscarEn) {
    const objetivo = normalizar(q);
    filas = filas.filter((row) =>
      buscarEn(row).some((campo) =>
        normalizar(String(campo ?? "")).includes(objetivo),
      ),
    );
  }

  for (const f of filtros) {
    const valor = leer(params, f.key);
    if (valor) filas = filas.filter((row) => f.valor(row) === valor);
  }

  const total = filas.length;
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const pedida = Number.parseInt(leer(params, clavePagina), 10);
  const pagina = Math.min(
    Math.max(Number.isFinite(pedida) && pedida > 0 ? pedida : 1, 1),
    paginas,
  );

  const desde = (pagina - 1) * porPagina;
  return {
    filas: filas.slice(desde, desde + porPagina),
    total,
    pagina,
    porPagina,
  };
}

/** Opciones de un filtro, deducidas de los datos y ordenadas alfabéticamente. */
export function opcionesDe<T>(
  rows: readonly T[],
  valor: (row: T) => string,
): { value: string; label: string }[] {
  return [...new Set(rows.map(valor))]
    .sort((a, b) => a.localeCompare(b, "es-AR"))
    .map((v) => ({ value: v, label: v }));
}
