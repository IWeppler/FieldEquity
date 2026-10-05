import { crearClienteServidor } from "@/lib/supabase/servidor";
import { valorDeLosCampos } from "@/lib/campos";
import {
  parametroDe,
  type ParametroCategoria,
} from "@/lib/parametros-categoria";
import {
  traerCampos,
  traerParametros,
  traerPreciosReferencia,
  traerTasaciones,
  valorDeLaTierraAl,
} from "./catalogos";
import { traerConteos } from "./existencias";
import { superficieDelPeriodo } from "@/lib/superficie";
import { traerUsos } from "./catalogos";
import { traerEjercicios, type Ejercicio } from "./ejercicios";
import { traerGastos, traerVentas } from "./operaciones";

/**
 * El cierre del ejercicio.
 *
 * Calcula el resultado de una campaña con UNA definición, la misma para todas:
 *
 *     resultado = ventas − gasto operativo + variación de hacienda
 *     retorno   = (resultado + apreciación de la tierra) / capital de apertura
 *
 * Eso es lo que arregla el problema de fondo de la pantalla de retornos: los
 * históricos venían de otra época y otra fórmula, y convivían con el retorno de
 * hoy como si fueran comparables. Recalcular todos con esta función los vuelve
 * comparables o los deja marcados como incompletos, que también es una
 * respuesta honesta.
 *
 * Cerrar no congela nada: se puede volver a correr y recalcula con lo que haya
 * cargado. Lo que queda escrito es a qué números llegó y cuándo.
 */

export type CalculoCierre = {
  etiqueta: string;
  ventas: number;
  gastoOperativo: number;
  retiros: number;
  kilosVendidos: number;
  /** Valuación del ganado al cerrar, según el último conteo del ejercicio. */
  haciendaFinal: number | null;
  haciendaInicial: number | null;
  variacionHacienda: number | null;
  valorCampoInicial: number | null;
  valorCampoFinal: number;
  apreciacionTierra: number | null;
  resultado: number | null;
  retorno: number | null;
  capitalInicial: number | null;
  /**
   * Hectáreas ganaderas del ejercicio, ponderadas por días.
   *
   * Viaja con el resultado y se muestra al lado de cada indicador por
   * hectárea: cuando un campo pasa a alquilado, el kg/ha cae porque cambió el
   * denominador, no porque el campo haya producido menos. Sin este número al
   * lado, ese salto se lee como un derrumbe.
   */
  hectareasGanaderas: number;
  hectareasTotales: number;
  /** True si algún campo cambió de uso adentro del ejercicio. */
  cambioDeUso: boolean;
  /** Margen bruto por hectárea ganadera. */
  margenPorHectarea: number | null;
  /** Qué le falta a este ejercicio para que el número sea completo. */
  faltantes: string[];
};

/** Valúa un conteo a precios de referencia. */
function valuar(
  filas: { categoria: string; cabezas: number; pesoPromedio: number | null }[],
  precios: { categoria: string; usdPorKg: number }[],
  parametros: readonly ParametroCategoria[],
): number {
  return filas.reduce((total, f) => {
    const precio = precios.find((p) => p.categoria === f.categoria)?.usdPorKg;
    if (!precio) return total;
    const peso = f.pesoPromedio || parametroDe(f.categoria, parametros).pesoKg;
    return total + f.cabezas * peso * precio;
  }, 0);
}

export async function calcularCierre(
  ejercicio: Ejercicio,
): Promise<CalculoCierre> {
  const rango = { desde: ejercicio.desde, hasta: ejercicio.hasta };

  const [
    ventas,
    gastos,
    conteos,
    precios,
    parametros,
    campos,
    usos,
    tasaciones,
  ] = await Promise.all([
    traerVentas(rango),
    traerGastos(rango),
    traerConteos(),
    traerPreciosReferencia(),
    traerParametros(),
    traerCampos(),
    traerUsos(),
    traerTasaciones(),
  ]);

  // La superficie que sostuvo hacienda EN ESTE ejercicio. El capital usa la
  // total: la tierra alquilada sigue siendo del dueño.
  const superficie = superficieDelPeriodo(
    usos,
    ejercicio.desde,
    ejercicio.hasta,
    campos,
  );

  const totalVentas = ventas.reduce((a, v) => a + v.total, 0);
  const kilosVendidos = ventas.reduce((a, v) => a + v.kilos, 0);
  const gastoOperativo = gastos
    .filter((g) => g.naturaleza !== "retiro")
    .reduce((a, g) => a + g.monto, 0);
  const retiros = gastos
    .filter((g) => g.naturaleza === "retiro")
    .reduce((a, g) => a + g.monto, 0);

  // El conteo que cierra el ejercicio: el último dentro del rango. El de
  // apertura es el último ANTERIOR al inicio, o el marcado como apertura.
  const dentro = conteos.filter(
    (c) => c.fecha >= ejercicio.desde && c.fecha <= ejercicio.hasta,
  );
  const fechaCierre = dentro.length > 0 ? dentro[0].fecha : null;
  const anteriores = conteos.filter((c) => c.fecha < ejercicio.desde);
  const fechaApertura =
    dentro.find((c) => c.tipo === "apertura")?.fecha ??
    (anteriores.length > 0 ? anteriores[0].fecha : null);

  const haciendaFinal = fechaCierre
    ? valuar(
        conteos.filter((c) => c.fecha === fechaCierre),
        precios,
        parametros,
      )
    : null;

  // La apertura cargada a mano gana sobre el conteo: es la que el Administrador
  // revisó.
  const haciendaInicial =
    ejercicio.haciendaInicial ??
    (fechaApertura
      ? valuar(
          conteos.filter((c) => c.fecha === fechaApertura),
          precios,
          parametros,
        )
      : null);

  // La tierra vale lo que valía EN CADA FECHA: la tasación vigente al abrir y
  // la vigente al cerrar. Antes el valor de apertura había que cargarlo a mano
  // y el de cierre era siempre el de hoy, así que la apreciación de un
  // ejercicio viejo salía con precios de hoy.
  const alCerrar = valorDeLaTierraAl(ejercicio.hasta, tasaciones, campos);
  const alAbrir = valorDeLaTierraAl(ejercicio.desde, tasaciones, campos);

  const valorCampoFinal =
    alCerrar.camposSinTasar === 0 ? alCerrar.valor : valorDeLosCampos(campos);

  // Lo cargado a mano gana sobre la tasación: es lo que el Administrador
  // revisó.
  const valorCampoInicial =
    ejercicio.valorCampoInicial ??
    (alAbrir.camposSinTasar === 0 ? alAbrir.valor : null);

  const variacionHacienda =
    haciendaFinal !== null && haciendaInicial !== null
      ? haciendaFinal - haciendaInicial
      : null;

  const apreciacionTierra =
    valorCampoInicial !== null ? valorCampoFinal - valorCampoInicial : null;

  const capitalInicial =
    valorCampoInicial !== null && haciendaInicial !== null
      ? valorCampoInicial + haciendaInicial
      : null;

  const resultado =
    variacionHacienda !== null
      ? totalVentas - gastoOperativo + variacionHacienda
      : null;

  const retorno =
    resultado !== null && apreciacionTierra !== null && capitalInicial
      ? (resultado + apreciacionTierra) / capitalInicial
      : null;

  // Lo que falta se dice, no se completa con un supuesto: un retorno inventado
  // es peor que un casillero vacío.
  const faltantes: string[] = [];
  if (haciendaInicial === null)
    faltantes.push("valuación de la hacienda al abrir");
  if (haciendaFinal === null) faltantes.push("conteo de cierre");
  if (valorCampoInicial === null)
    faltantes.push(
      `tasación de la tierra al ${ejercicio.desde} (${alAbrir.camposSinTasar} campo sin tasar)`,
    );
  if (ventas.length === 0) faltantes.push("ventas del ejercicio");

  return {
    etiqueta: ejercicio.etiqueta,
    hectareasGanaderas: superficie.ganadera,
    hectareasTotales: superficie.total,
    cambioDeUso: superficie.cambioEnElPeriodo,
    margenPorHectarea:
      resultado !== null && superficie.ganadera > 0
        ? resultado / superficie.ganadera
        : null,
    ventas: totalVentas,
    gastoOperativo,
    retiros,
    kilosVendidos,
    haciendaFinal,
    haciendaInicial,
    variacionHacienda,
    valorCampoInicial,
    valorCampoFinal,
    apreciacionTierra,
    resultado,
    retorno,
    capitalInicial,
    faltantes,
  };
}

/** El cálculo de todos los ejercicios, con la misma definición. */
export async function calcularTodos(): Promise<CalculoCierre[]> {
  const ejercicios = await traerEjercicios();
  const calculos: CalculoCierre[] = [];
  for (const e of ejercicios) {
    calculos.push(await calcularCierre(e));
  }
  return calculos;
}

/** Los retornos que ya se pueden comparar entre sí. */
export async function serieDeRetornos(): Promise<
  { ejercicio: string; retorno: number }[]
> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("ejercicios")
    .select("etiqueta, retorno")
    .not("retorno", "is", null)
    .is("deleted_at", null)
    .order("desde");

  return (data ?? []).map((e) => ({
    ejercicio: e.etiqueta,
    retorno: Number(e.retorno),
  }));
}
