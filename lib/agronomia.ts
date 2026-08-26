/**
 * Las cinco cifras que miden un campo como campo, no como caja.
 *
 * El resto del sistema mide plata: cuánto entró, cuánto salió, cuánto rindió el
 * capital. Este archivo mide producción, que es la otra mitad —- y la que
 * permite comparar este campo contra cualquier otro del país y contra sí mismo
 * entre años, sin que la inflación ni el momento de venta ensucien la lectura.
 *
 * La regla que ordena todo el módulo: **kilos vendidos no es producción**. Un
 * campo puede vender poco en un ejercicio y haber producido muchísimo porque
 * retuvo hacienda. Producción es lo vendido MÁS lo que engordó adentro del
 * alambrado, menos lo que entró comprado —- un animal comprado no lo produjo
 * este campo.
 */

import { hectareasGanaderas } from "./campos";
import { parametroDe, type ParametroCategoria } from "./parametros-categoria";
import {
  CAMPOS,
  COMPRAS,
  DESTETE,
  PARICION,
  PRECIO_REALIZADO,
  PRENEZ,
  RESULTADO_EJERCICIO,
  STOCK,
} from "./fixtures";

type FilaStock = { categoria: string; cabezas: number; pesoPromedio?: number };

/**
 * Kilos vivos del rodeo.
 *
 * Usa la pesada real de la categoría cuando está cargada y cae al parámetro de
 * configuración cuando no: una estimación explícita es mejor que una columna
 * vacía, y sin kilos de inventario no hay producción que calcular.
 */
export function kilosDeStock(
  stock: readonly FilaStock[],
  parametros?: readonly ParametroCategoria[],
): number {
  return stock.reduce((total, fila) => {
    const peso =
      fila.pesoPromedio || parametroDe(fila.categoria, parametros).pesoKg;
    return total + fila.cabezas * peso;
  }, 0);
}

/**
 * Equivalentes vaca del rodeo: cuánto consume, no cuánto pesa.
 *
 * Dos campos con las mismas cabezas pueden tener cargas muy distintas si uno
 * tiene vacas con cría y el otro terneros.
 */
export function equivalentesVaca(
  stock: readonly FilaStock[],
  parametros?: readonly ParametroCategoria[],
): number {
  return stock.reduce(
    (total, fila) =>
      total +
      fila.cabezas * parametroDe(fila.categoria, parametros).equivalenteVaca,
    0,
  );
}

export type Produccion = {
  /** Kilos de carne producidos en el ejercicio. */
  kilos: number;
  kilosVendidos: number;
  /** Lo que engordó adentro: inventario final menos inicial. */
  variacionInventario: number;
  kilosComprados: number;
  inventarioInicial: number;
  inventarioFinal: number;
  /** El inventario inicial en kilos todavía es una estimación. */
  inicialEstimado: boolean;
  /** La métrica de la ganadería. */
  kilosPorHectarea: number;
  /** Carga: equivalentes vaca por hectárea ganadera. */
  cargaPorHectarea: number;
  equivalentesVaca: number;
  /**
   * Kilos producidos por cada 100 kg de animal mantenidos. Junto con kg/ha
   * dice si el campo produce o solamente sostiene hacienda.
   */
  eficienciaDeStock: number;
  /** Gasto operativo sobre kilos PRODUCIDOS, no vendidos. */
  costoPorKiloProducido: number;
  costoPorKiloVendido: number;
  hectareas: number;
};

export function produccionDelEjercicio(
  parametros?: readonly ParametroCategoria[],
): Produccion {
  const { kilosVendidos, gastos, haciendaInicial, haciendaFinal } =
    RESULTADO_EJERCICIO;

  const inventarioFinal = kilosDeStock(STOCK, parametros);

  // Todavía no hay stock inicial cargado en kilos: se estima valuando el
  // inventario de apertura al mismo USD/kg que el de cierre. Es un puente
  // hasta que la importación traiga las existencias del ejercicio anterior —-
  // por eso viaja marcado como estimado y la pantalla lo dice.
  const inventarioInicial =
    haciendaFinal > 0 ? inventarioFinal * (haciendaInicial / haciendaFinal) : 0;

  const kilosComprados = COMPRAS.reduce((a, c) => a + c.kilos, 0);
  const variacionInventario = inventarioFinal - inventarioInicial;
  const kilos = kilosVendidos + variacionInventario - kilosComprados;

  const hectareas = hectareasGanaderas(CAMPOS);
  const ev = equivalentesVaca(STOCK, parametros);
  const inventarioPromedio = (inventarioInicial + inventarioFinal) / 2;

  return {
    kilos,
    kilosVendidos,
    variacionInventario,
    kilosComprados,
    inventarioInicial,
    inventarioFinal,
    inicialEstimado: true,
    kilosPorHectarea: hectareas > 0 ? kilos / hectareas : 0,
    cargaPorHectarea: hectareas > 0 ? ev / hectareas : 0,
    equivalentesVaca: ev,
    eficienciaDeStock: inventarioPromedio > 0 ? kilos / inventarioPromedio : 0,
    costoPorKiloProducido: kilos > 0 ? gastos / kilos : 0,
    costoPorKiloVendido: kilosVendidos > 0 ? gastos / kilosVendidos : 0,
    hectareas,
  };
}

/* --------------------------------------------------- cadena reproductiva -- */

export type CadenaReproductiva = {
  entoradas: number;
  prenadas: number;
  nacidos: number;
  destetados: number;
  prenez: number;
  paricion: number;
  destete: number;
  /** Kilos de ternero destetado por vaca entorada: el resultado real de la cría. */
  kilosPorVacaEntorada: number;
  kilosDestetados: number;
  pesoDestetePromedio: number;
  /** Puntos que se caen entre el tacto y el destete. */
  fugaEnPuntos: number;
  /** Los terneros que esos puntos representan. */
  fugaEnCabezas: number;
  /** Lo que valían esos terneros al precio realizado de la categoría. */
  fugaEnDolares: number;
  /** Dónde se pierden: antes de nacer o después. */
  perdidaGestacion: number;
  perdidaCrianza: number;
};

/**
 * Preñez → parición → destete → kilos por vaca entorada.
 *
 * El último número es el resultado real de un rodeo de cría; todo lo anterior
 * es camino. Y lo que ningún Excel muestra es la CAÍDA entre el tacto y el
 * destete: preñez y destete viven en planillas distintas, así que la fuga —-
 * terneros que se preñaron y no se destetaron —- no la ve nadie. Acá se mide en
 * puntos, en cabezas y en plata, que es la unidad en la que duele.
 */
export function cadenaReproductiva(): CadenaReproductiva {
  const entoradas = PRENEZ.reduce((a, p) => a + p.diagnosticadas, 0);
  const prenadas = PRENEZ.reduce((a, p) => a + p.prenadas, 0);
  const nacidos = PARICION.reduce((a, p) => a + p.nacidos, 0);
  const destetados = DESTETE.reduce((a, d) => a + d.terneros, 0);
  const kilosDestetados = DESTETE.reduce(
    (a, d) => a + d.terneros * d.pesoPromedio,
    0,
  );

  const prenez = entoradas > 0 ? prenadas / entoradas : 0;
  const destete = entoradas > 0 ? destetados / entoradas : 0;
  const pesoDestetePromedio = destetados > 0 ? kilosDestetados / destetados : 0;

  const precioTernero =
    PRECIO_REALIZADO.find((p) => p.categoria === "Ternero")?.usdPorKg ?? 0;

  return {
    entoradas,
    prenadas,
    nacidos,
    destetados,
    prenez,
    paricion: entoradas > 0 ? nacidos / entoradas : 0,
    destete,
    kilosPorVacaEntorada: entoradas > 0 ? kilosDestetados / entoradas : 0,
    kilosDestetados,
    pesoDestetePromedio,
    fugaEnPuntos: prenez - destete,
    fugaEnCabezas: prenadas - destetados,
    fugaEnDolares:
      (prenadas - destetados) * pesoDestetePromedio * precioTernero,
    perdidaGestacion: prenadas - nacidos,
    perdidaCrianza: nacidos - destetados,
  };
}

/* ----------------------------------------------------- producir o alquilar */

export type ProducirOAlquilar = {
  /** Margen bruto del ejercicio sobre las hectáreas ganaderas. */
  margenPorHectarea: number;
  margenBruto: number;
  hectareas: number;
  /** Lo que rendiría la misma hectárea alquilada. Null si nadie lo cargó. */
  rentaPorHectarea: number | null;
  /** Cuántas veces rinde producir contra alquilar. Null sin renta cargada. */
  ventaja: number | null;
  /** El margen expresado en kilos de novillo, como se habla en el campo. */
  kilosNovilloPorHectarea: number;
};

/**
 * La única pregunta estructural que tiene un inversor: ¿conviene producir o
 * alquilar?
 *
 * El margen bruto por hectárea es la unidad con la que se compara cualquier
 * campo, y ponerlo al lado de la renta de la zona convierte el dashboard de
 * reporte de lo que pasó en herramienta para decidir. Si producir no le gana a
 * alquilar, la respuesta correcta puede ser no producir —- y eso hay que poder
 * verlo.
 */
export function producirOAlquilar(
  margenBruto: number,
  rentaPorHectarea: number | null,
): ProducirOAlquilar {
  const hectareas = hectareasGanaderas(CAMPOS);
  const margenPorHectarea = hectareas > 0 ? margenBruto / hectareas : 0;

  const precioNovillo =
    PRECIO_REALIZADO.find((p) => p.categoria === "Novillo")?.usdPorKg ?? 0;

  return {
    margenPorHectarea,
    margenBruto,
    hectareas,
    rentaPorHectarea,
    ventaja:
      rentaPorHectarea && rentaPorHectarea > 0
        ? margenPorHectarea / rentaPorHectarea
        : null,
    kilosNovilloPorHectarea:
      precioNovillo > 0 ? margenPorHectarea / precioNovillo : 0,
  };
}
