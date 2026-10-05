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

import { parametroDe, type ParametroCategoria } from "./parametros-categoria";

type FilaStock = { categoria: string; cabezas: number; pesoPromedio?: number };

/**
 * Kilos vivos del ganado.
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
 * Equivalentes vaca del ganado: cuánto consume, no cuánto pesa.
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
  /** Kilos producidos. Null cuando falta el inventario de apertura. */
  kilos: number | null;
  kilosVendidos: number;
  /** Lo que engordó adentro: inventario final menos inicial. */
  variacionInventario: number | null;
  kilosComprados: number;
  inventarioInicial: number | null;
  inventarioFinal: number;
  /** La métrica de la ganadería. Null sin apertura cargada. */
  kilosPorHectarea: number | null;
  /** Carga: equivalentes vaca por hectárea ganadera. */
  cargaPorHectarea: number;
  equivalentesVaca: number;
  /** Kilos producidos por kilo mantenido. */
  eficienciaDeStock: number | null;
  /** Gasto operativo sobre kilos PRODUCIDOS, no vendidos. */
  costoPorKiloProducido: number | null;
  costoPorKiloVendido: number | null;
  hectareas: number;
};

export function produccionDelEjercicio(datos: {
  parametros?: readonly ParametroCategoria[];
  stock: readonly {
    categoria: string;
    cabezas: number;
    pesoPromedio?: number;
  }[];
  /** Kilos vendidos en el ejercicio. */
  kilosVendidos: number;
  /** Kilos comprados: un animal comprado no lo produjo este campo. */
  kilosComprados: number;
  /** Gasto operativo del ejercicio, para el costo por kilo. */
  gastoOperativo: number;
  /** Kilos de inventario al abrir. Null si no hay conteo de apertura. */
  inventarioInicial: number | null;
  /** Hectáreas GANADERAS del período, ponderadas por días. */
  hectareasGanaderas: number;
}): Produccion {
  const {
    parametros,
    stock,
    kilosVendidos,
    kilosComprados,
    gastoOperativo,
    hectareasGanaderas: hectareas,
  } = datos;

  const inventarioFinal = kilosDeStock(stock, parametros);
  const inventarioInicial = datos.inventarioInicial;

  // Sin inventario de apertura no hay producción: se dice, no se estima. Una
  // estimación arrastrada cinco años deja de ser estimación y pasa a ser un
  // número inventado con historia.
  const variacionInventario =
    inventarioInicial === null ? null : inventarioFinal - inventarioInicial;
  const kilos =
    variacionInventario === null
      ? null
      : kilosVendidos + variacionInventario - kilosComprados;

  const ev = equivalentesVaca(stock, parametros);
  const inventarioPromedio =
    inventarioInicial === null
      ? null
      : (inventarioInicial + inventarioFinal) / 2;

  return {
    kilos,
    kilosVendidos,
    variacionInventario,
    kilosComprados,
    inventarioInicial,
    inventarioFinal,
    kilosPorHectarea:
      kilos !== null && hectareas > 0 ? kilos / hectareas : null,
    cargaPorHectarea: hectareas > 0 ? ev / hectareas : 0,
    equivalentesVaca: ev,
    eficienciaDeStock:
      kilos !== null && inventarioPromedio ? kilos / inventarioPromedio : null,
    costoPorKiloProducido: kilos && kilos > 0 ? gastoOperativo / kilos : null,
    costoPorKiloVendido:
      kilosVendidos > 0 ? gastoOperativo / kilosVendidos : null,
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
 * El último número es el resultado real de un ganado de cría; todo lo anterior
 * es camino. Y lo que ningún Excel muestra es la CAÍDA entre el tacto y el
 * destete: preñez y destete viven en planillas distintas, así que la fuga —-
 * terneros que se preñaron y no se destetaron —- no la ve nadie. Acá se mide en
 * puntos, en cabezas y en plata, que es la unidad en la que duele.
 */
export function cadenaReproductiva(datos: {
  prenez: readonly { diagnosticadas: number; prenadas: number }[];
  destete: readonly { terneros: number; pesoPromedio: number }[];
  precios: readonly { categoria: string; usdPorKg: number }[];
  /**
   * Nacimientos del período. Salen de los movimientos tipo "nacimiento": es el
   * eslabón entre el tacto y el destete, y antes era un fixture inventado.
   */
  nacidos: number;
}): CadenaReproductiva {
  const tactos = datos.prenez;
  const destetes = datos.destete;
  const precios = datos.precios;
  const nacidos = datos.nacidos;

  const entoradas = tactos.reduce((a, p) => a + p.diagnosticadas, 0);
  const prenadas = tactos.reduce((a, p) => a + p.prenadas, 0);
  const destetados = destetes.reduce((a, d) => a + d.terneros, 0);
  const kilosDestetados = destetes.reduce(
    (a, d) => a + d.terneros * d.pesoPromedio,
    0,
  );

  const prenez = entoradas > 0 ? prenadas / entoradas : 0;
  const destete = entoradas > 0 ? destetados / entoradas : 0;
  const pesoDestetePromedio = destetados > 0 ? kilosDestetados / destetados : 0;

  const precioTernero =
    precios.find((p) => p.categoria === "Ternero")?.usdPorKg ?? 0;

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
  /** Margen bruto de la ganadería sobre las hectáreas que produjeron. */
  margenPorHectarea: number;
  margenBruto: number;
  hectareasGanaderas: number;
  /** Lo que dejó el alquiler por hectárea alquilada, ya cobrado. */
  rentaPorHectarea: number | null;
  hectareasArrendadas: number;
  rentaCobrada: number;
  /** True si al contrato le falta algún cobro del período. */
  rentaIncompleta: boolean;
  /** Cuántos cobros preveía el contrato en el período. */
  cobrosEsperados: number;
  /** El margen expresado en kilos de novillo, como se habla en el campo. */
  kilosNovilloPorHectarea: number;
};

/**
 * Las dos cifras, una al lado de la otra. Sin veredicto.
 *
 * Ya no hace falta una "renta de referencia de la zona" inventada: el
 * alquiler de Don Pancho es el comparable perfecto —- mismo dueño, misma
 * zona, mismo año, datos propios. Lo que rindió produciendo contra lo que
 * rindió alquilando.
 *
 * Y no se declara ganador. Las dos cifras no son equivalentes: el alquiler
 * llega neto, sin riesgo climático ni de precio, y libera el capital que la
 * ganadería tiene inmovilizado en hacienda. Poner un "rinde 4,7×" arriba de eso
 * sería comparar dos cosas como si fueran la misma, que es justo lo que un
 * inversor no quiere que el sistema haga por él.
 */
export function producirOAlquilar({
  precios = [],
  margenBruto,
  hectareasGanaderas,
  rentaCobrada,
  hectareasArrendadas,
  rentaIncompleta = false,
  cobrosEsperados = 0,
}: {
  /** Precios realizados del ejercicio, para expresar el margen en kilos. */
  precios?: readonly { categoria: string; usdPorKg: number }[];
  margenBruto: number;
  hectareasGanaderas: number;
  rentaCobrada: number;
  hectareasArrendadas: number;
  rentaIncompleta?: boolean;
  cobrosEsperados?: number;
}): ProducirOAlquilar {
  const margenPorHectarea =
    hectareasGanaderas > 0 ? margenBruto / hectareasGanaderas : 0;

  const precioNovillo =
    precios.find((p) => p.categoria === "Novillo")?.usdPorKg ?? 0;

  return {
    margenPorHectarea,
    margenBruto,
    hectareasGanaderas,
    rentaPorHectarea:
      hectareasArrendadas > 0 ? rentaCobrada / hectareasArrendadas : null,
    hectareasArrendadas,
    rentaCobrada,
    rentaIncompleta,
    cobrosEsperados,
    kilosNovilloPorHectarea:
      precioNovillo > 0 ? margenPorHectarea / precioNovillo : 0,
  };
}
