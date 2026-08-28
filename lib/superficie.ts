/**
 * Cuánta superficie sostiene hacienda, y desde cuándo.
 *
 * Este archivo corrige el error más caro que tuvo el sistema: TODO indicador
 * agronómico —- kilos por hectárea, carga, margen por hectárea —- venía
 * dividiendo por las 1.810 ha de los dos campos, cuando Don Pancho está
 * alquilado. Los valores reales son casi el doble de lo que mostraba: la carga
 * no es 0,83 EV/ha, es del orden de 1,63.
 *
 * Dos reglas, y no se mezclan:
 *
 *   - **Agronómico** (kg/ha, EV/ha, margen/ha): divide por la superficie
 *     GANADERA vigente en ese ejercicio. Si el uso cambia a mitad de año, se
 *     pondera por días —- un campo que estuvo alquilado nueve meses no aportó
 *     un año de pasto.
 *   - **Patrimonial** (capital, capital/ha): superficie TOTAL. La tierra
 *     alquilada sigue siendo del dueño; sacarla del patrimonio borra un activo
 *     que existe.
 *
 * Y el uso es historial, no atributo. Un campo que pasa a alquilado en abril
 * cambia el denominador del ejercicio, y sin fechas ese cambio se lee como un
 * derrumbe productivo que nunca ocurrió.
 */

export type UsoEstablecimiento = {
  establecimientoId: string;
  campo: string;
  desde: string;
  /** Null = vigente. */
  hasta: string | null;
  uso: "ganadero" | "arrendado" | "arrendado_sin_canon";
  superficieHa: number;
  canonUsdHa: number | null;
};

const dia = (iso: string) => new Date(`${iso}T00:00:00`).getTime();
const DIA_MS = 86_400_000;

/** Días de solapamiento entre dos períodos. El de arriba puede ser abierto. */
function diasSolapados(
  uso: UsoEstablecimiento,
  desde: string,
  hasta: string,
): number {
  const inicio = Math.max(dia(uso.desde), dia(desde));
  const fin = Math.min(uso.hasta ? dia(uso.hasta) : dia(hasta), dia(hasta));
  return fin <= inicio ? 0 : (fin - inicio) / DIA_MS;
}

export type SuperficieDelPeriodo = {
  /** Ponderada por días: es la que divide los indicadores agronómicos. */
  ganadera: number;
  /** Toda la tierra del dueño, alquilada incluida. Es capital. */
  total: number;
  /** Ganadera si el uso no hubiera cambiado en el medio. */
  ganaderaAlCierre: number;
  /** Qué campos aportaron pasto y cuántos días. */
  detalle: { campo: string; hectareas: number; dias: number; parte: number }[];
  /** True si algún campo cambió de uso adentro del período. */
  cambioEnElPeriodo: boolean;
  dias: number;
};

/**
 * La superficie ganadera de un período, ponderada por días.
 *
 * Un campo que estuvo ganadero medio ejercicio aporta media superficie: es la
 * única forma de que kg/ha no salte cuando lo que cambió fue el denominador.
 */
export function superficieDelPeriodo(
  usos: readonly UsoEstablecimiento[],
  desde: string,
  hasta: string,
  camposTotales: readonly { nombre: string; hectareas: number | null }[] = [],
): SuperficieDelPeriodo {
  const dias = Math.max(1, (dia(hasta) - dia(desde)) / DIA_MS);

  const detalle: SuperficieDelPeriodo["detalle"] = [];
  let ponderada = 0;
  let alCierre = 0;
  let alInicio = 0;

  for (const uso of usos) {
    const solapados = diasSolapados(uso, desde, hasta);
    if (solapados <= 0) continue;
    if (uso.uso !== "ganadero") continue;

    // Vigente el primer día del período: sirve para saber si la superficie
    // ganadera cambió adentro del ejercicio.
    if (
      dia(uso.desde) <= dia(desde) &&
      (!uso.hasta || dia(uso.hasta) > dia(desde))
    ) {
      alInicio += uso.superficieHa;
    }

    ponderada += uso.superficieHa * (solapados / dias);
    detalle.push({
      campo: uso.campo,
      hectareas: uso.superficieHa,
      dias: Math.round(solapados),
      parte: solapados / dias,
    });

    // Vigente al final del período: el tramo que cubre el último día.
    const cubreElCierre =
      dia(uso.desde) < dia(hasta) &&
      (!uso.hasta || dia(uso.hasta) >= dia(hasta));
    if (cubreElCierre) alCierre += uso.superficieHa;
  }

  const total = camposTotales.reduce((a, c) => a + (c.hectareas ?? 0), 0);

  return {
    ganadera: Math.round(ponderada * 100) / 100,
    total,
    ganaderaAlCierre: alCierre,
    detalle: detalle.sort((a, b) => b.hectareas - a.hectareas),
    // Cambió de verdad solo si la superficie GANADERA es distinta al principio
    // y al final. Un campo que pasa de alquilado sin canon a alquilado con
    // canon cambia de uso, pero no mueve el denominador de lo agronómico.
    cambioEnElPeriodo: Math.abs(alInicio - alCierre) > 0.01,
    dias: Math.round(dias),
  };
}

/** La superficie ganadera de hoy: la de los tramos abiertos. */
export function superficieGanaderaHoy(
  usos: readonly UsoEstablecimiento[],
  hoy = new Date(),
): number {
  const fecha = hoy.toISOString().slice(0, 10);
  return usos
    .filter(
      (u) =>
        u.uso === "ganadero" &&
        u.desde <= fecha &&
        (u.hasta === null || u.hasta > fecha),
    )
    .reduce((a, u) => a + u.superficieHa, 0);
}

/**
 * La receptividad que corresponde a la superficie ganadera de hoy.
 *
 * Cada campo tiene la suya: promediar a ciegas dos campos de calidad distinta
 * da un número que no describe a ninguno. Se pondera por hectárea ganadera y
 * se ignoran los campos que no tienen el dato —- mejor una receptividad de la
 * mitad del establecimiento, dicha, que una inventada para el total.
 */
export function receptividadVigente(
  usos: readonly UsoEstablecimiento[],
  receptividades: Map<string, number | null>,
  hoy = new Date(),
): { evHa: number | null; cubre: number } {
  const fecha = hoy.toISOString().slice(0, 10);
  let ponderada = 0;
  let hectareas = 0;

  for (const u of usos) {
    if (u.uso !== "ganadero") continue;
    if (u.desde > fecha || (u.hasta !== null && u.hasta <= fecha)) continue;

    const receptividad = receptividades.get(u.establecimientoId);
    if (!receptividad) continue;

    ponderada += receptividad * u.superficieHa;
    hectareas += u.superficieHa;
  }

  return {
    evHa: hectareas > 0 ? ponderada / hectareas : null,
    cubre: hectareas,
  };
}
