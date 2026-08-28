/**
 * Lo que el inventario ya tiene decidido.
 *
 * Acá se proyectan CANTIDADES y nunca precios. La diferencia no es de estilo:
 *
 *   - Las vacas preñadas hoy son terneros en nueve meses, y esos terneros son
 *     novillos vendibles en dos años. Eso no es un pronóstico, es aritmética
 *     sobre el stock que ya existe. La biología no es una opinión.
 *   - Un precio a doce meses sí es una hipótesis, y ponerla en un dashboard que
 *     lee alguien que operó mercados es regalar credibilidad: si erra, se
 *     quema; si acierta, fue suerte.
 *
 * Por eso este archivo cuenta cabezas y kilos. Donde el precio sea inevitable,
 * el sistema muestra escenarios —- ver `sensibilidadAlPrecio` —- y no un número.
 */

import { parametroDe, type ParametroCategoria } from "./parametros-categoria";

/** Meses de gestación desde el tacto hasta el parto. */
const MESES_HASTA_PARIR = 6;

export type TrimestreProyectado = {
  /** "T1 2027" */
  etiqueta: string;
  /** Mes en que arranca el trimestre, ISO corto. */
  desde: string;
  /** Cabezas que llegan a peso de venta en el trimestre. */
  disponibles: { categoria: string; cabezas: number; kilos: number }[];
  cabezas: number;
  kilos: number;
  /** Terneros que nacen en el trimestre, según los tactos ya hechos. */
  nacimientos: number;
};

function trimestreDe(fecha: Date): { etiqueta: string; desde: string } {
  const mes = fecha.getMonth();
  const inicio = Math.floor(mes / 3) * 3;
  const arranque = new Date(fecha.getFullYear(), inicio, 1);
  // Trimestres calendario: el ejercicio ganadero ordena la contabilidad, pero
  // la disponibilidad de hacienda se habla por trimestre del año.
  return {
    etiqueta: `T${Math.floor(inicio / 3) + 1} ${arranque.getFullYear()}`,
    desde: `${arranque.getFullYear()}-${String(inicio + 1).padStart(2, "0")}`,
  };
}

function sumarMeses(fecha: Date, meses: number): Date {
  return new Date(fecha.getFullYear(), fecha.getMonth() + meses, 1);
}

/**
 * Hacienda disponible por trimestre, sin pronosticar nada.
 *
 * Cada categoría llega a peso de venta en la cantidad de meses que dice su
 * parámetro; las preñeces diagnosticadas se convierten en nacimientos a los
 * seis meses del tacto. Todo sale de datos ya cargados.
 */
export function existenciasComprometidas(
  datos: {
    stock: readonly {
      categoria: string;
      cabezas: number;
      pesoPromedio?: number;
    }[];
    prenez: readonly { fecha: string; prenadas: number }[];
    parametros?: readonly ParametroCategoria[];
  },
  hoy = new Date(),
  trimestres = 8,
): TrimestreProyectado[] {
  const { stock, prenez, parametros } = datos;
  const base = new Date(hoy.getFullYear(), hoy.getMonth(), 1);

  const periodos: TrimestreProyectado[] = [];
  for (let i = 0; i < trimestres; i++) {
    const inicio = sumarMeses(base, i * 3);
    periodos.push({
      ...trimestreDe(inicio),
      disponibles: [],
      cabezas: 0,
      kilos: 0,
      nacimientos: 0,
    });
  }

  const indiceDe = (fecha: Date) => {
    const meses =
      (fecha.getFullYear() - base.getFullYear()) * 12 +
      (fecha.getMonth() - base.getMonth());
    return Math.floor(meses / 3);
  };

  for (const fila of stock) {
    const p = parametroDe(fila.categoria, parametros);
    // Las estructurales no se proyectan como venta: los vientres no son
    // mercadería, son la fábrica.
    if (p.mesesAVenta === null) continue;

    const i = indiceDe(sumarMeses(base, p.mesesAVenta));
    const periodo = periodos[i];
    if (!periodo) continue;

    const kilos = fila.cabezas * (fila.pesoPromedio || p.pesoKg);
    periodo.disponibles.push({
      categoria: fila.categoria,
      cabezas: fila.cabezas,
      kilos,
    });
    periodo.cabezas += fila.cabezas;
    periodo.kilos += kilos;
  }

  for (const tacto of prenez) {
    const parto = sumarMeses(
      new Date(`${tacto.fecha}T00:00:00`),
      MESES_HASTA_PARIR,
    );
    const periodo = periodos[indiceDe(parto)];
    if (periodo) periodo.nacimientos += tacto.prenadas;
  }

  for (const periodo of periodos) {
    periodo.disponibles.sort((a, b) => b.cabezas - a.cabezas);
  }

  return periodos;
}
