import { crearClienteServidor } from "@/lib/supabase/servidor";
import { rotularTipo } from "./catalogos";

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
  fecha: string;
  categoria: string;
  cabezas: number;
  kilos: number;
  precioPorKg: number;
  total: number;
  comprador: string;
};

export async function traerVentas(rango: Rango = null): Promise<FilaVenta[]> {
  const supabase = await crearClienteServidor();
  const consulta = supabase
    .from("ventas")
    .select(
      "fecha, cantidad, peso, precio_por_kg, total, comprador, moneda_original, tipo_cambio_snapshot, categorias_hacienda(nombre)",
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
  categoria: string;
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
      "fecha, monto, descripcion, tipo, naturaleza, moneda_original, tipo_cambio_snapshot, categorias_gasto(nombre, tipo, naturaleza)",
    )
    .is("deleted_at", null);

  const { data } = await acotar(consulta, rango).order("fecha", {
    ascending: false,
  });

  return (data ?? []).map((g) => {
    const rubro = uno<{ nombre: string; tipo: string; naturaleza: string }>(
      g.categorias_gasto,
    );

    return {
      fecha: g.fecha,
      categoria: rubro?.nombre ?? "—",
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

export type FilaCobranza = {
  venta: string;
  comprador: string;
  total: number;
  cobrado: number;
  diasVencida: number;
};

/** Plazo de pago que se asume mientras nadie cargue el vencimiento real. */
const DIAS_DE_PLAZO = 30;

/**
 * Las ventas con lo que se cobró de cada una.
 *
 * Los días de vencida se calculan contra un plazo fijo porque la venta todavía
 * no guarda su condición de pago. Es un supuesto, no un dato: cuando el schema
 * tenga vencimiento, sale de acá.
 */
export async function traerCobranzas(
  rango: Rango = null,
  hoy = new Date(),
): Promise<FilaCobranza[]> {
  const supabase = await crearClienteServidor();
  const consulta = supabase
    .from("ventas")
    .select(
      "id, fecha, total, moneda_original, tipo_cambio_snapshot, comprador, categorias_hacienda(nombre), pagos_recibidos(monto, moneda_original, tipo_cambio_snapshot, deleted_at)",
    )
    .is("deleted_at", null);

  const { data } = await acotar(consulta, rango).order("fecha", {
    ascending: false,
  });

  return (data ?? [])
    .map((v) => {
      const tc =
        v.tipo_cambio_snapshot === null ? null : Number(v.tipo_cambio_snapshot);
      const total = aDolares(Number(v.total), v.moneda_original, tc);

      const pagos = (v.pagos_recibidos ?? []) as {
        monto: number;
        moneda_original: string;
        tipo_cambio_snapshot: number | null;
        deleted_at: string | null;
      }[];
      const cobrado = pagos
        .filter((p) => !p.deleted_at)
        .reduce(
          (a, p) =>
            a +
            aDolares(
              Number(p.monto),
              p.moneda_original,
              p.tipo_cambio_snapshot === null
                ? null
                : Number(p.tipo_cambio_snapshot),
            ),
          0,
        );

      const dias = Math.floor(
        (hoy.getTime() - new Date(`${v.fecha}T12:00:00`).getTime()) /
          86_400_000,
      );
      const categoria =
        uno<{ nombre: string }>(v.categorias_hacienda)?.nombre ?? "—";
      const [anio, mes, dia] = v.fecha.split("-");

      return {
        venta: `${categoria} · ${dia}/${mes}`,
        comprador: v.comprador ?? "—",
        total,
        cobrado,
        diasVencida: cobrado >= total ? 0 : Math.max(0, dias - DIAS_DE_PLAZO),
        anio,
      };
    })
    .map(({ anio: _anio, ...fila }) => fila);
}
