import { crearClienteServidor } from "@/lib/supabase/servidor";

/**
 * El alquiler de Don Pancho: un canon indexado a mercadería.
 *
 * No es un ingreso fijo. Son 300 kg de maíz por hectárea por año, en dos
 * cobros, valuados al precio de CADA fecha. Eso cambia dos cosas:
 *
 *   - Los dos cobros de un mismo año pueden caer a precios muy distintos. Se
 *     muestran por separado; promediarlos borra exactamente lo que hace que
 *     este contrato sea distinto de uno en pesos fijos.
 *   - Cada cobro guarda el precio con el que se liquidó y de dónde salió, igual
 *     que las operaciones guardan su tipo de cambio. Un cobro viejo NO se
 *     revalúa con el maíz de hoy: sería inventar plata que nunca entró.
 */

function uno<T>(rel: unknown): T | null {
  if (!rel) return null;
  return (Array.isArray(rel) ? (rel[0] ?? null) : rel) as T | null;
}

export type Contrato = {
  id: string;
  establecimientoId: string;
  campo: string;
  kgPorHa: number;
  cultivo: string;
  hectareas: number;
  vigenciaDesde: string;
  vigenciaHasta: string | null;
  mesesDeCobro: number[];
  fuentePrecio: string | null;
  /** Kilos de mercadería por año que fija el contrato. */
  kgPorAnio: number;
};

export async function traerContratos(): Promise<Contrato[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("contrato_arrendamiento")
    .select(
      "id, establecimiento_id, kg_por_ha, cultivo, hectareas, vigencia_desde, vigencia_hasta, meses_de_cobro, fuente_precio, establecimiento(nombre)",
    )
    .is("deleted_at", null)
    .order("vigencia_desde", { ascending: false });

  return (data ?? []).map((c) => ({
    id: c.id,
    establecimientoId: c.establecimiento_id,
    campo: uno<{ nombre: string }>(c.establecimiento)?.nombre ?? "—",
    kgPorHa: Number(c.kg_por_ha),
    cultivo: c.cultivo,
    hectareas: Number(c.hectareas),
    vigenciaDesde: c.vigencia_desde,
    vigenciaHasta: c.vigencia_hasta,
    mesesDeCobro: (c.meses_de_cobro ?? []) as number[],
    fuentePrecio: c.fuente_precio,
    kgPorAnio: Number(c.kg_por_ha) * Number(c.hectareas),
  }));
}

export type Cobro = {
  id: string;
  contratoId: string;
  campo: string;
  fecha: string;
  kgTotales: number;
  /** El precio con el que se liquidó este cobro. Congelado. */
  precioCommodity: number;
  unidadPrecio: string;
  fuentePrecio: string;
  montoUsd: number | null;
  montoArs: number | null;
  tipoCambioSnapshot: number | null;
  /** USD por hectárea que dejó este cobro. */
  usdPorHa: number | null;
};

export async function traerCobros(rango?: {
  desde: string;
  hasta: string;
}): Promise<Cobro[]> {
  const supabase = await crearClienteServidor();
  let consulta = supabase
    .from("cobro_arrendamiento")
    .select(
      "id, contrato_id, fecha, kg_totales, precio_commodity, unidad_precio, fuente_precio, monto_ars, monto_usd, tipo_cambio_snapshot, contrato_arrendamiento(hectareas, establecimiento(nombre))",
    )
    .is("deleted_at", null);

  if (rango)
    consulta = consulta.gte("fecha", rango.desde).lte("fecha", rango.hasta);

  const { data } = await consulta.order("fecha", { ascending: false });

  return (data ?? []).map((c) => {
    const contrato = uno<{
      hectareas: number;
      establecimiento: unknown;
    }>(c.contrato_arrendamiento);
    const hectareas = Number(contrato?.hectareas ?? 0);

    const montoArs = c.monto_ars === null ? null : Number(c.monto_ars);
    const tc =
      c.tipo_cambio_snapshot === null ? null : Number(c.tipo_cambio_snapshot);

    // Si vino en pesos, los dólares salen del cambio de ESE día. Sin cambio no
    // se inventa uno.
    const montoUsd =
      c.monto_usd !== null
        ? Number(c.monto_usd)
        : montoArs !== null && tc
          ? montoArs / tc
          : null;

    return {
      id: c.id,
      contratoId: c.contrato_id,
      campo: uno<{ nombre: string }>(contrato?.establecimiento)?.nombre ?? "—",
      fecha: c.fecha,
      kgTotales: Number(c.kg_totales),
      precioCommodity: Number(c.precio_commodity),
      unidadPrecio: c.unidad_precio,
      fuentePrecio: c.fuente_precio,
      montoArs,
      montoUsd,
      tipoCambioSnapshot: tc,
      usdPorHa:
        montoUsd !== null && hectareas > 0 ? montoUsd / hectareas : null,
    };
  });
}

export type PrecioCommodity = {
  id: string;
  cultivo: string;
  fecha: string;
  precio: number;
  unidad: string;
  moneda: string;
  fuente: string;
};

export async function traerPreciosCommodity(): Promise<PrecioCommodity[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("precio_commodity")
    .select("id, cultivo, fecha, precio, unidad, moneda, fuente")
    .is("deleted_at", null)
    .order("fecha", { ascending: false });

  return (data ?? []).map((p) => ({
    id: p.id,
    cultivo: p.cultivo,
    fecha: p.fecha,
    precio: Number(p.precio),
    unidad: p.unidad,
    moneda: p.moneda,
    fuente: p.fuente,
  }));
}

export type RentaDelPeriodo = {
  /** Lo efectivamente cobrado en el período, en dólares. */
  cobrado: number;
  /** Por hectárea alquilada. Es la cifra comparable contra el margen ganadero. */
  usdPorHa: number;
  hectareas: number;
  cobros: Cobro[];
  /** Cuántos kilos de mercadería representó. */
  kgTotales: number;
  /** True si el contrato tiene cobros pendientes en el período. */
  incompleto: boolean;
  cobrosEsperados: number;
};

/**
 * La renta del alquiler en un período, con lo que efectivamente entró.
 *
 * No se proyecta el cobro que falta: si el contrato prevé dos cobros y entró
 * uno, se dice. Estimar el segundo obliga a suponer un precio de maíz, que es
 * justamente lo que este modelo evita.
 */
export function rentaDelPeriodo(
  cobros: Cobro[],
  contratos: Contrato[],
  desde: string,
  hasta: string,
): RentaDelPeriodo {
  const delPeriodo = cobros.filter((c) => c.fecha >= desde && c.fecha <= hasta);
  const cobrado = delPeriodo.reduce((a, c) => a + (c.montoUsd ?? 0), 0);

  const vigentes = contratos.filter(
    (c) =>
      c.vigenciaDesde <= hasta &&
      (c.vigenciaHasta === null || c.vigenciaHasta >= desde),
  );
  const hectareas = vigentes.reduce((a, c) => a + c.hectareas, 0);

  // Cuántos cobros deberían caer adentro del período, según los meses pactados.
  const cobrosEsperados = vigentes.reduce((total, contrato) => {
    let cuenta = 0;
    const inicio = new Date(`${desde}T00:00:00`);
    const fin = new Date(`${hasta}T00:00:00`);
    const cursor = new Date(inicio);

    while (cursor <= fin) {
      const dentroDeVigencia =
        cursor.toISOString().slice(0, 10) >= contrato.vigenciaDesde &&
        (contrato.vigenciaHasta === null ||
          cursor.toISOString().slice(0, 10) <= contrato.vigenciaHasta);
      if (
        dentroDeVigencia &&
        contrato.mesesDeCobro.includes(cursor.getMonth() + 1)
      ) {
        cuenta++;
      }
      cursor.setMonth(cursor.getMonth() + 1);
    }
    return total + cuenta;
  }, 0);

  return {
    cobrado,
    usdPorHa: hectareas > 0 ? cobrado / hectareas : 0,
    hectareas,
    cobros: delPeriodo,
    kgTotales: delPeriodo.reduce((a, c) => a + c.kgTotales, 0),
    incompleto: delPeriodo.length < cobrosEsperados,
    cobrosEsperados,
  };
}
