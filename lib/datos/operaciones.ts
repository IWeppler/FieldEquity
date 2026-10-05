import { crearClienteServidor } from "@/lib/supabase/servidor";
import { rotularTipo } from "./catalogos";
import { estadoDeCuota } from "@/lib/cuotas";

/**
 * Una relación embebida de PostgREST.
 *
 * El cliente la tipa como arreglo aunque la clave foránea sea a uno solo. Se
 * normaliza acá para que las funciones de abajo no repitan el mismo casteo.
 */
function uno<T>(rel: unknown): T | null {
  if (!rel) return null;
  return (Array.isArray(rel) ? (rel[0] ?? null) : rel) as T | null;
}

/**
 * Ventas, compras, gastos y cobranzas, leídos de la base.
 *
 * Los importes viajan en dólares: la columna `moneda` de cada fila lo declara y
 * el sistema guarda USD como canónico. Si algún día entra una fila en pesos, es
 * ACÁ donde hay que convertirla con su `tipo_cambio_snapshot` —- no en la
 * pantalla, o cada pantalla convertiría distinto.
 */

/**
 * El rango de fechas de un ejercicio, para filtrar.
 *
 * Null = todo lo cargado. Cada listado lo recibe en vez de traer la historia
 * entera: el selector de ejercicio tiene que filtrar de verdad, no cambiar un
 * rótulo.
 */
export type Rango = { desde: string; hasta: string } | null;

/** Acota una consulta al ejercicio elegido. Sin rango, trae todo lo cargado. */
export function acotar<
  T extends {
    gte: (c: string, v: string) => T;
    lte: (c: string, v: string) => T;
  },
>(consulta: T, rango: Rango): T {
  return rango
    ? consulta.gte("fecha", rango.desde).lte("fecha", rango.hasta)
    : consulta;
}

/** Un importe guardado, llevado al canónico del sistema. */
function aDolares(monto: number, moneda: string, snapshot: number | null) {
  if (moneda !== "ARS") return monto;
  // Sin snapshot no se inventa un tipo de cambio: se devuelve el número tal
  // cual y queda visible que algo falta, en vez de un importe plausible y falso.
  return snapshot && snapshot > 0 ? monto / snapshot : monto;
}

export type FilaVenta = {
  id: string;
  fecha: string;
  categoria: string;
  cabezas: number;
  kilos: number;
  precioPorKg: number;
  /** Importe bruto, antes de descuentos. No es el total a cobrar. */
  total: number;
  comprador: string;
  /** Número de la liquidación. "—" si la fila todavía no tiene comprobante. */
  comprobante: string;
  /** La liquidación cargada con su desglose. Null = venta sin papel. */
  liquidacionId: string | null;
  /** Consignataria que liquidó, si hay papel. No es el comprador. */
  consignataria: string | null;
  nota: string | null;
};

export async function traerVentas(rango: Rango = null): Promise<FilaVenta[]> {
  const supabase = await crearClienteServidor();
  const consulta = supabase
    .from("ventas")
    .select(
      "id, fecha, cantidad, peso, precio_por_kg, total, comprador, comprobante, nota, liquidacion_id, moneda_original, tipo_cambio_snapshot, categorias_hacienda(nombre), liquidaciones(consignataria)",
    )
    .is("deleted_at", null);

  const { data } = await acotar(consulta, rango).order("fecha", {
    ascending: false,
  });

  return (data ?? []).map((v) => {
    const tc =
      v.tipo_cambio_snapshot === null ? null : Number(v.tipo_cambio_snapshot);
    const kilos = v.peso === null ? 0 : Number(v.peso);
    const total = aDolares(Number(v.total), v.moneda_original, tc);

    return {
      fecha: v.fecha,
      categoria: uno<{ nombre: string }>(v.categorias_hacienda)?.nombre ?? "—",
      cabezas: v.cantidad,
      kilos,
      precioPorKg:
        v.precio_por_kg === null
          ? kilos > 0
            ? total / kilos
            : 0
          : aDolares(Number(v.precio_por_kg), v.moneda_original, tc),
      total,
      comprador: v.comprador ?? "—",
      comprobante: v.comprobante ?? "—",
      id: v.id,
      liquidacionId: v.liquidacion_id,
      consignataria:
        uno<{ consignataria: string | null }>(v.liquidaciones)?.consignataria ??
        null,
      nota: v.nota,
    };
  });
}

export type FilaCompra = {
  fecha: string;
  categoria: string;
  cabezas: number;
  kilos: number;
  precioPorKg: number;
  total: number;
  vendedor: string;
};

export async function traerCompras(rango: Rango = null): Promise<FilaCompra[]> {
  const supabase = await crearClienteServidor();
  const consulta = supabase
    .from("compras")
    .select(
      "fecha, cantidad, peso, precio_por_kg, total, vendedor, moneda_original, tipo_cambio_snapshot, categorias_hacienda(nombre)",
    )
    .is("deleted_at", null);

  const { data } = await acotar(consulta, rango).order("fecha", {
    ascending: false,
  });

  return (data ?? []).map((c) => {
    const tc =
      c.tipo_cambio_snapshot === null ? null : Number(c.tipo_cambio_snapshot);
    const kilos = c.peso === null ? 0 : Number(c.peso);
    const total = aDolares(Number(c.total), c.moneda_original, tc);

    return {
      fecha: c.fecha,
      categoria: uno<{ nombre: string }>(c.categorias_hacienda)?.nombre ?? "—",
      cabezas: c.cantidad,
      kilos,
      precioPorKg:
        c.precio_por_kg === null
          ? kilos > 0
            ? total / kilos
            : 0
          : aDolares(Number(c.precio_por_kg), c.moneda_original, tc),
      total,
      vendedor: c.vendedor ?? "—",
    };
  });
}

export type FilaGasto = {
  fecha: string;
  /** El grupo corto (ver lib/grupos-gasto). Es lo que se muestra y se filtra. */
  categoria: string;
  /** El rubro de la base, como detalle. */
  rubro: string;
  naturaleza: string;
  tipo: string;
  descripcion: string;
  monto: number;
};

export async function traerGastos(rango: Rango = null): Promise<FilaGasto[]> {
  const supabase = await crearClienteServidor();
  const consulta = supabase
    .from("gastos")
    .select(
      "fecha, monto, descripcion, tipo, naturaleza, moneda_original, tipo_cambio_snapshot, categorias_gasto(nombre, grupo, tipo, naturaleza)",
    )
    .is("deleted_at", null);

  const { data } = await acotar(consulta, rango).order("fecha", {
    ascending: false,
  });

  return (data ?? []).map((g) => {
    const rubro = uno<{
      nombre: string;
      grupo: string | null;
      tipo: string;
      naturaleza: string;
    }>(g.categorias_gasto);

    return {
      fecha: g.fecha,
      categoria: rubro?.grupo ?? rubro?.nombre ?? "—",
      rubro: rubro?.nombre ?? "—",
      // El gasto puede traer su propio tipo y naturaleza; si no, manda el rubro,
      // que es donde la clasificación no cambia nunca.
      naturaleza: g.naturaleza ?? rubro?.naturaleza ?? "operativo",
      tipo: rotularTipo(g.tipo ?? rubro?.tipo ?? "variable"),
      descripcion: g.descripcion ?? "—",
      monto: aDolares(
        Number(g.monto),
        g.moneda_original,
        g.tipo_cambio_snapshot === null ? null : Number(g.tipo_cambio_snapshot),
      ),
    };
  });
}

export type EstadoCobranza =
  | "cobrada"
  | "por_vencer"
  | "por_acreditar"
  | "demorada"
  | "sin_papel";

export type FilaCobranza = {
  id: string;
  venta: string;
  comprador: string;
  /** Lo que hay que cobrar: bruto − gastos + IVA − retenciones, en USD. */
  total: number;
  cobrado: number;
  /** Días desde el vencimiento de la cuota demorada más vieja. 0 si no hay. */
  diasVencida: number;
  /** Cuánto de lo cobrado se dio por cobrado sin confirmación. */
  asumido: number;
  estado: EstadoCobranza;
  /** Próxima cuota sin confirmar, si hay. */
  proxima: string | null;
  href: string;
};

/**
 * Lo que se cobra de cada venta, según las cuotas del papel y la regla de
 * `lib/cuotas`: pasado el margen, una cuota se da por cobrada; solo cuenta
 * como deuda la que alguien marcó demorada.
 *
 * La unidad es la liquidación, no la fila de venta: la consignataria paga por
 * liquidación, en las fechas que dice el comprobante. En una consignación
 * compartida se toma solo la parte del campo (la proporción de su bruto).
 *
 * Las ventas sin papel no tienen condición de pago: no se puede saber si se
 * cobraron. Se muestran aparte y NO cuentan como vencidas —- casi todas son
 * de hace años y decir "vencida" sería inventar una deuda.
 */
export async function traerCobranzas(
  rango: Rango = null,
  hoy = new Date(),
): Promise<FilaCobranza[]> {
  const supabase = await crearClienteServidor();
  const hoyIso = hoy.toISOString().slice(0, 10);
  const consulta = supabase
    .from("ventas")
    .select(
      "id, fecha, total, moneda_original, tipo_cambio_snapshot, comprador, liquidacion_id, categorias_hacienda(nombre), liquidaciones(id, numero, bruto, total, titular, vencimientos(fecha, importe, cobrado_el, demorada, deleted_at))",
    )
    .is("deleted_at", null);

  const { data } = await acotar(consulta, rango).order("fecha", {
    ascending: false,
  });

  type Liq = {
    id: string;
    numero: string;
    bruto: number;
    total: number | null;
    vencimientos: {
      fecha: string;
      importe: number;
      cobrado_el: string | null;
      demorada: boolean | null;
      deleted_at: string | null;
    }[];
  };

  const porLiq = new Map<
    string,
    { liq: Liq; bruto: number; tc: number | null; moneda: string; cats: Set<string>; compradores: Set<string>; fecha: string }
  >();
  const filas: FilaCobranza[] = [];

  for (const v of data ?? []) {
    const categoria =
      uno<{ nombre: string }>(v.categorias_hacienda)?.nombre ?? "—";
    const [, mes, dia] = v.fecha.split("-");
    const tc =
      v.tipo_cambio_snapshot === null ? null : Number(v.tipo_cambio_snapshot);
    const liq = uno<Liq>(v.liquidaciones);

    if (!liq) {
      const total = aDolares(Number(v.total), v.moneda_original, tc);
      filas.push({
        id: v.id,
        venta: `${categoria} · ${dia}/${mes}/${v.fecha.slice(2, 4)}`,
        comprador: v.comprador ?? "—",
        total,
        cobrado: total,
        diasVencida: 0,
        asumido: 0,
        estado: "sin_papel",
        proxima: null,
        href: `/operaciones/ventas/${v.id}`,
      });
      continue;
    }

    const x = porLiq.get(liq.id) ?? {
      liq,
      bruto: 0,
      tc,
      moneda: v.moneda_original,
      cats: new Set<string>(),
      compradores: new Set<string>(),
      fecha: v.fecha,
    };
    x.bruto += Number(v.total);
    x.cats.add(categoria);
    x.compradores.add(v.comprador ?? "—");
    porLiq.set(liq.id, x);
  }

  for (const [, x] of porLiq) {
    // Parte del campo sobre el papel entero: 1 salvo en consignaciones
    // compartidas, donde el papel trae cabezas de otro dueño.
    const parte = Number(x.liq.bruto) > 0 ? x.bruto / Number(x.liq.bruto) : 1;
    const cuotas = (x.liq.vencimientos ?? [])
      .filter((c) => !c.deleted_at)
      .map((c) => ({
        fecha: c.fecha,
        importe: Number(c.importe),
        ...estadoDeCuota(
          { fecha: c.fecha, cobradoEl: c.cobrado_el, demorada: Boolean(c.demorada) },
          hoyIso,
        ),
      }));
    const aUsd = (m: number) => aDolares(m * parte, x.moneda, x.tc);
    const suma = (xs: typeof cuotas) => xs.reduce((a, c) => a + c.importe, 0);
    const total = aUsd(suma(cuotas));
    const cobradas = cuotas.filter((c) => c.estado === "cobrada");
    const cobrado = aUsd(suma(cobradas));
    const asumido = aUsd(suma(cobradas.filter((c) => c.asumida)));
    const demoradas = cuotas.filter((c) => c.estado === "demorada");
    const abiertas = cuotas
      .filter((c) => c.estado === "por_vencer" || c.estado === "por_acreditar")
      .map((c) => c.fecha)
      .sort();
    const estado: EstadoCobranza = demoradas.length
      ? "demorada"
      : cuotas.some((c) => c.estado === "por_acreditar")
        ? "por_acreditar"
        : cuotas.some((c) => c.estado === "por_vencer")
          ? "por_vencer"
          : "cobrada";
    const [, mes, dia] = x.fecha.split("-");

    filas.push({
      id: x.liq.id,
      venta: `${[...x.cats].join(", ")} · ${dia}/${mes}/${x.fecha.slice(2, 4)}`,
      comprador: [...x.compradores].join(", "),
      total,
      cobrado,
      asumido,
      diasVencida: demoradas.reduce((a, c) => Math.max(a, c.diasVencida), 0),
      estado,
      proxima: abiertas[0] ?? null,
      href: `/operaciones/liquidaciones/${x.liq.id}`,
    });
  }

  return filas;
}

/* -------------------------------------------- compras y ventas, una tabla */

export type FilaOperacionHacienda = {
  id: string;
  tipo: "venta" | "compra";
  fecha: string;
  categoria: string;
  /** Siempre positivo: el signo lo pone el tipo. */
  cabezas: number;
  kilos: number;
  precioPorKg: number;
  /** Bruto en USD, antes de gastos e IVA. */
  total: number;
  /** Comprador si es venta, vendedor si es compra. */
  contraparte: string;
  comprobante: string;
  liquidacionId: string | null;
  consignataria: string | null;
  href: string | null;
};

/**
 * Ventas y compras en una sola lista, ordenadas por fecha.
 *
 * Son el mismo tipo de hecho —- hacienda que entra o sale a cambio de plata
 * —- y en dos pantallas separadas no se veía la historia del rodeo de un
 * vistazo. Cada una sigue en su tabla de la base porque llevan datos
 * distintos (la venta tiene liquidación, cuotas y comisión).
 */
export async function traerOperacionesHacienda(
  rango: Rango = null,
): Promise<FilaOperacionHacienda[]> {
  const supabase = await crearClienteServidor();
  const [ventas, { data: compras }] = await Promise.all([
    traerVentas(rango),
    acotar(
      supabase
        .from("compras")
        .select(
          "id, fecha, cantidad, peso, precio_por_kg, total, vendedor, comprobante, moneda_original, tipo_cambio_snapshot, categorias_hacienda(nombre)",
        )
        .is("deleted_at", null),
      rango,
    ),
  ]);

  const deVentas: FilaOperacionHacienda[] = ventas.map((v) => ({
    id: v.id,
    tipo: "venta",
    fecha: v.fecha,
    categoria: v.categoria,
    cabezas: v.cabezas,
    kilos: v.kilos,
    precioPorKg: v.precioPorKg,
    total: v.total,
    contraparte: v.comprador,
    comprobante: v.comprobante,
    liquidacionId: v.liquidacionId,
    consignataria: v.consignataria,
    href: v.liquidacionId
      ? `/operaciones/liquidaciones/${v.liquidacionId}`
      : `/operaciones/ventas/${v.id}`,
  }));

  const deCompras: FilaOperacionHacienda[] = (compras ?? []).map((c) => {
    const tc =
      c.tipo_cambio_snapshot === null ? null : Number(c.tipo_cambio_snapshot);
    const kilos = c.peso === null ? 0 : Number(c.peso);
    const total = aDolares(Number(c.total), c.moneda_original, tc);
    return {
      id: c.id,
      tipo: "compra",
      fecha: c.fecha,
      categoria: uno<{ nombre: string }>(c.categorias_hacienda)?.nombre ?? "—",
      cabezas: c.cantidad,
      kilos,
      precioPorKg:
        c.precio_por_kg === null
          ? kilos > 0
            ? total / kilos
            : 0
          : aDolares(Number(c.precio_por_kg), c.moneda_original, tc),
      total,
      contraparte: c.vendedor ?? "—",
      comprobante: c.comprobante ?? "—",
      liquidacionId: null,
      consignataria: null,
      href: null,
    };
  });

  return [...deVentas, ...deCompras].sort((a, b) =>
    b.fecha.localeCompare(a.fecha),
  );
}
