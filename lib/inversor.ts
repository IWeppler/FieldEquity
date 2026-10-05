/**
 * El campo leído como posición de una cartera.
 *
 * El resto del sistema responde "cómo anduvo el campo". Este archivo responde
 * otra pregunta, que es la del Inversor: esto es una posición —- ¿la mantengo,
 * la agrando o la achico? Todo lo de acá existe para esa decisión, y está
 * escrito en el idioma en el que la va a pensar alguien que operó mercados:
 * rendimiento del activo contra alfa de la gestión, capital fijo contra capital
 * de trabajo, sensibilidad, riesgo de contraparte, volatilidad, cupón contra
 * retorno total.
 */

import { parametroDe, type ParametroCategoria } from "./parametros-categoria";

/* ------------------------------------------------- tierra contra operación */

export type DescomposicionRetorno = {
  /** Todo lo que rindió el capital: las tres fuentes juntas. */
  total: number;
  /** Lo que se apreció la tierra. Pasa sin que nadie críe una vaca. */
  tierra: number;
  /** El aporte de la ganadería: el alfa de quien administra. */
  operacion: number;
  /** El canon del campo alquilado. Llega neto y sin riesgo climático. */
  alquiler: number;
  apreciacionTierra: number;
  resultadoOperacion: number;
  renta: number;
  capitalInicial: number;
  /** Qué parte del retorno total explicó la tierra. */
  parteDeLaTierra: number;
};

/**
 * Las TRES fuentes del retorno: ganadería, alquiler y tierra.
 *
 * Si el campo rindió 13% y la tierra se apreció 10%, la ganadería aportó 3%, y
 * esa distinción cambia la decisión: la apreciación se cobra por tener el
 * activo, el resto se cobra por administrarlo bien.
 */
export function descomposicionDelRetorno({
  resultadoOperacion,
  renta = 0,
  apreciacionTierra,
  capitalInicial,
}: {
  resultadoOperacion: number;
  /** Lo cobrado por el alquiler en el período. */
  renta?: number;
  apreciacionTierra: number;
  capitalInicial: number;
}): DescomposicionRetorno {
  const tierra = capitalInicial > 0 ? apreciacionTierra / capitalInicial : 0;
  const operacion =
    capitalInicial > 0 ? resultadoOperacion / capitalInicial : 0;
  const alquiler = capitalInicial > 0 ? renta / capitalInicial : 0;
  const total = tierra + operacion + alquiler;

  return {
    total,
    tierra,
    operacion,
    alquiler,
    apreciacionTierra,
    resultadoOperacion,
    renta,
    capitalInicial,
    parteDeLaTierra: total !== 0 ? tierra / total : 0,
  };
}

/* ----------------------------------------------------------------- liquidez */

export type Liquidez = {
  /** La tierra: no se vende sin vender el negocio. */
  tierra: number;
  /** Vientres y toros: vendibles en el papel, pero destruyen producción futura. */
  estructural: number;
  /** Novillos, novillitos y terneros: se venden en 90 días sin consecuencias. */
  realizable: number;
  total: number;
  /** Qué parte del patrimonio se puede convertir sin romper nada. */
  parteRealizable: number;
  detalle: {
    categoria: string;
    cabezas: number;
    valor: number;
    liquidez: "estructural" | "realizable";
  }[];
};

/**
 * Qué parte del patrimonio es convertible en efectivo.
 *
 * Responde algo muy concreto: "si mañana necesito plata, ¿cuánto saco sin
 * romper nada?". Un patrimonio de dos millones y medio suena líquido hasta que
 * se ve que la tierra no se vende y que las vacas de cría son capital de
 * trabajo: venderlas es vender los terneros del año que viene.
 *
 * La hacienda se valúa por categoría al precio realizado y después se ajusta
 * para que el total cierre con la valuación del ganado: el precio realizado es
 * de lo vendido, no de lo que quedó en el campo.
 */
export function liquidezDelPatrimonio({
  valorCampo,
  valorHacienda,
  parametros,
  stock,
  precios,
}: {
  valorCampo: number;
  valorHacienda: number;
  parametros?: readonly ParametroCategoria[];
  stock: readonly {
    categoria: string;
    cabezas: number;
    pesoPromedio?: number;
  }[];
  precios: readonly { categoria: string; usdPorKg: number }[];
}): Liquidez {
  const filas = stock.map((fila) => {
    const p = parametroDe(fila.categoria, parametros);
    const precio =
      precios.find((x) => x.categoria === fila.categoria)?.usdPorKg ?? 0;
    const peso = fila.pesoPromedio || p.pesoKg;
    return {
      categoria: fila.categoria,
      cabezas: fila.cabezas,
      bruto: fila.cabezas * peso * precio,
      liquidez: p.liquidez,
    };
  });

  const bruto = filas.reduce((a, f) => a + f.bruto, 0);
  const ajuste = bruto > 0 ? valorHacienda / bruto : 0;

  const detalle = filas.map((f) => ({
    categoria: f.categoria,
    cabezas: f.cabezas,
    valor: f.bruto * ajuste,
    liquidez: f.liquidez,
  }));

  const estructural = detalle
    .filter((f) => f.liquidez === "estructural")
    .reduce((a, f) => a + f.valor, 0);
  const realizable = detalle
    .filter((f) => f.liquidez === "realizable")
    .reduce((a, f) => a + f.valor, 0);
  const total = valorCampo + estructural + realizable;

  return {
    tierra: valorCampo,
    estructural,
    realizable,
    total,
    parteRealizable: total > 0 ? realizable / total : 0,
    detalle: detalle.sort((a, b) => b.valor - a.valor),
  };
}

/* ------------------------------------------------------------ sensibilidad */

export type Escenario = {
  /** −0.2, −0.1, 0, +0.1, +0.2 */
  variacion: number;
  valorHacienda: number;
  patrimonio: number;
  retorno: number;
  /** Diferencia contra el patrimonio de hoy. */
  impacto: number;
};

const VARIACIONES = [-0.2, -0.1, 0, 0.1, 0.2];

/**
 * Qué pasa con el patrimonio si se mueve el precio de la hacienda.
 *
 * La valuación del ganado es una posición marcada a mercado: la foto estática
 * esconde cuánto de la ganancia del ejercicio fue producción y cuánto fue el
 * precio moviéndose a favor. La tabla de escenarios lo pone a la vista sin
 * pronosticar nada —- son cinco supuestos explícitos, no una predicción.
 */
export function sensibilidadAlPrecio({
  valorCampo,
  valorHacienda,
  resultado,
  capitalInicial,
}: {
  valorCampo: number;
  valorHacienda: number;
  resultado: number;
  capitalInicial: number;
}): Escenario[] {
  const patrimonioBase = valorCampo + valorHacienda;

  return VARIACIONES.map((variacion) => {
    const hacienda = valorHacienda * (1 + variacion);
    const patrimonio = valorCampo + hacienda;
    // Mover el precio del ganado mueve la valuación de cierre, y con ella el
    // resultado: la hacienda que quedó en el campo vale otra cosa.
    const resultadoEscenario = resultado + (hacienda - valorHacienda);

    return {
      variacion,
      valorHacienda: hacienda,
      patrimonio,
      retorno: capitalInicial > 0 ? resultadoEscenario / capitalInicial : 0,
      impacto: patrimonio - patrimonioBase,
    };
  });
}

/* ------------------------------------------- riesgo de contraparte y aging */

export type TramoAging = {
  tramo: string;
  saldo: number;
  parte: number;
};

export type RiesgoDeCobranza = {
  saldoTotal: number;
  tramos: TramoAging[];
  porComprador: {
    comprador: string;
    saldo: number;
    vencido: number;
    parte: number;
    /** Los días de la factura más vieja sin cobrar. */
    diasMaximo: number;
  }[];
  /** Qué parte del saldo depende del comprador más grande. */
  concentracion: number;
};

const TRAMOS: { tramo: string; hasta: number }[] = [
  { tramo: "Corriente", hasta: 0 },
  { tramo: "1 a 30", hasta: 30 },
  { tramo: "31 a 60", hasta: 60 },
  { tramo: "61 a 90", hasta: 90 },
  { tramo: "Más de 90", hasta: Infinity },
];

/**
 * La cobranza abierta por antigüedad y por comprador.
 *
 * Un total vencido no dice si el problema es un cliente puntual o algo
 * sistemático; la apertura sí. Y en el campo esto no es teoría: los
 * frigoríficos quiebran seguido, así que saber cuánto cuelga de uno solo es
 * riesgo de crédito y de concentración, no un detalle administrativo.
 */
export function riesgoDeCobranza(
  cobranzas: readonly {
    comprador: string;
    total: number;
    cobrado: number;
    diasVencida: number;
  }[],
): RiesgoDeCobranza {
  const abiertas = cobranzas
    .map((c) => ({
      comprador: c.comprador,
      saldo: c.total - c.cobrado,
      dias: c.diasVencida,
    }))
    .filter((c) => c.saldo > 0);

  const saldoTotal = abiertas.reduce((a, c) => a + c.saldo, 0);

  const tramos = TRAMOS.map(({ tramo, hasta }, i) => {
    const desde = i === 0 ? -Infinity : TRAMOS[i - 1].hasta;
    const saldo = abiertas
      .filter((c) =>
        i === 0 ? c.dias <= 0 : c.dias > desde && c.dias <= hasta,
      )
      .reduce((a, c) => a + c.saldo, 0);
    return { tramo, saldo, parte: saldoTotal > 0 ? saldo / saldoTotal : 0 };
  });

  const porComprador = [
    ...abiertas
      .reduce((mapa, c) => {
        const previo = mapa.get(c.comprador) ?? {
          saldo: 0,
          vencido: 0,
          diasMaximo: 0,
        };
        mapa.set(c.comprador, {
          saldo: previo.saldo + c.saldo,
          vencido: previo.vencido + (c.dias > 0 ? c.saldo : 0),
          diasMaximo: Math.max(previo.diasMaximo, c.dias),
        });
        return mapa;
      }, new Map<string, { saldo: number; vencido: number; diasMaximo: number }>())
      .entries(),
  ]
    .map(([comprador, v]) => ({
      comprador,
      ...v,
      parte: saldoTotal > 0 ? v.saldo / saldoTotal : 0,
    }))
    .sort((a, b) => b.saldo - a.saldo);

  return {
    saldoTotal,
    tramos,
    porComprador,
    concentracion: porComprador[0]?.parte ?? 0,
  };
}

/* ------------------------------------------------------------ volatilidad */

export type Volatilidad = {
  promedio: number;
  /** Desvío estándar de los retornos por ejercicio. */
  desvio: number;
  mejor: number;
  peor: number;
  /** Retorno por unidad de riesgo. Null si todavía no hay dispersión. */
  retornoAjustado: number | null;
  ejercicios: number;
  /** Con menos de tres cierres, un desvío es un número sin significado. */
  suficiente: boolean;
};

/**
 * La dispersión de los retornos, no solo su promedio.
 *
 * Un campo que rindió 3, 4, 3,5, 3,3 y 4,5% es un activo distinto de uno que
 * hizo −2, 12, 1, 8 y 3%, aunque el promedio se parezca. Sale gratis del
 * histórico, y convierte un mal año climático de anécdota en dato de la
 * distribución.
 */
export function volatilidadHistorica(
  retornos: readonly { ejercicio: string; retorno: number }[],
): Volatilidad {
  const valores = retornos.map((r) => r.retorno);
  const n = valores.length;
  const promedio = n > 0 ? valores.reduce((a, v) => a + v, 0) / n : 0;

  // Desvío muestral: los ejercicios cerrados son una muestra de la historia del
  // campo, no la población entera.
  const desvio =
    n > 1
      ? Math.sqrt(
          valores.reduce((a, v) => a + (v - promedio) ** 2, 0) / (n - 1),
        )
      : 0;

  return {
    promedio,
    desvio,
    mejor: n > 0 ? Math.max(...valores) : 0,
    peor: n > 0 ? Math.min(...valores) : 0,
    retornoAjustado: desvio > 0 ? promedio / desvio : null,
    ejercicios: n,
    suficiente: n >= 3,
  };
}

/* --------------------------------------------- efectivo contra retorno total */

export type RendimientoEnEfectivo = {
  /** Los retiros sobre el capital: lo que efectivamente salió. */
  enEfectivo: number;
  /** Todo lo que rindió, haya salido o no. */
  total: number;
  /** Lo que quedó adentro en forma de más hacienda o más tierra. */
  retenido: number;
  retiros: number;
  /** Qué parte del retorno se cobró en plata. */
  parteEnEfectivo: number;
};

/**
 * Cupón contra retorno total.
 *
 * Un patrimonio puede crecer 13% y haber repartido casi nada, porque la
 * ganancia quedó en forma de más vacas caminando. Para alguien de renta fija
 * esa es la primera distinción que hace: una cosa es lo que rinde y otra es lo
 * que cobra.
 */
export function rendimientoEnEfectivo({
  retiros,
  retornoTotal,
  capitalInicial,
}: {
  retiros: number;
  retornoTotal: number;
  capitalInicial: number;
}): RendimientoEnEfectivo {
  const enEfectivo = capitalInicial > 0 ? retiros / capitalInicial : 0;

  return {
    enEfectivo,
    total: retornoTotal,
    retenido: retornoTotal - enEfectivo,
    retiros,
    parteEnEfectivo: retornoTotal !== 0 ? enEfectivo / retornoTotal : 0,
  };
}
