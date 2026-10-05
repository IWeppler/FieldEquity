import { crearClienteServidor } from "@/lib/supabase/servidor";
import { acotar, type Rango } from "./operaciones";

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
 * Hacienda: existencias y movimientos, leídos de la base.
 *
 * El stock sale del último conteo cargado y NO de la suma de movimientos. Son
 * dos cosas distintas a propósito: los movimientos dicen qué pasó, el conteo
 * dice qué hay. Compararlos es la reconciliación de existencias, y esa
 * comparación solo tiene sentido si cada uno se lee por su lado.
 */

export type FilaStock = {
  categoria: string;
  cabezas: number;
  pesoPromedio: number;
  potrero: string;
};

/** El conteo más reciente, por categoría y potrero. */
export async function traerStock(): Promise<FilaStock[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("existencias")
    .select(
      "fecha, cabezas, peso_promedio, categorias_hacienda(nombre, orden), potreros(nombre)",
    )
    .is("deleted_at", null)
    .order("fecha", { ascending: false });

  if (!data || data.length === 0) return [];

  // Solo la foto más nueva: un conteo viejo al lado de uno nuevo duplicaría
  // cabezas que no existen.
  const ultima = data[0].fecha;

  return data
    .filter((f) => f.fecha === ultima)
    .map((f) => ({
      categoria: uno<{ nombre: string }>(f.categorias_hacienda)?.nombre ?? "—",
      orden: uno<{ orden: number }>(f.categorias_hacienda)?.orden ?? 0,
      cabezas: f.cabezas,
      pesoPromedio: f.peso_promedio === null ? 0 : Number(f.peso_promedio),
      potrero: uno<{ nombre: string }>(f.potreros)?.nombre ?? "Sin asignar",
    }))
    .sort((a, b) => a.orden - b.orden)
    .map(({ orden: _orden, ...fila }) => fila);
}

/** Cuándo se hizo el conteo que se está mostrando. */
export async function fechaDelUltimoConteo(): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("existencias")
    .select("fecha")
    .is("deleted_at", null)
    .order("fecha", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data?.fecha ?? null;
}

export type FilaMovimiento = {
  fecha: string;
  tipo: string;
  categoria: string;
  cantidad: number;
  potrero: string;
  /** Ventas y compras: a dónde ir para ver la operación entera. */
  href?: string | null;
  /**
   * Por qué pasó: el motivo cargado, o la compra o venta de la que sale la
   * fila (con quién y con qué comprobante).
   */
  detalle?: string | null;
};

const ROTULO: Record<string, string> = {
  nacimiento: "Nacimiento",
  compra: "Compra",
  venta: "Venta",
  muerte: "Muerte",
  traslado: "Traslado",
  ajuste: "Ajuste",
  recategorizacion: "Cambio de categoría",
};

export async function traerMovimientos(
  rango: Rango = null,
): Promise<FilaMovimiento[]> {
  const supabase = await crearClienteServidor();
  const consulta = supabase
    .from("movimientos_hacienda")
    .select(
      "fecha, tipo, cantidad, nota, categorias_hacienda(nombre), origen:potrero_origen_id(nombre), destino:potrero_destino_id(nombre)",
    )
    .is("deleted_at", null);

  // Las ventas y las compras viven en sus propias tablas —- son operaciones
  // con plata, papel y comprador—- pero también son altas y bajas de
  // hacienda. Se suman acá para que el libro de movimientos esté completo;
  // una fila de movimientos_hacienda de tipo venta o compra se ignora para no
  // contar dos veces el mismo animal.
  const [{ data }, { data: ventas }, { data: compras }] = await Promise.all([
    acotar(consulta, rango).order("fecha", { ascending: false }),
    acotar(
      supabase
        .from("ventas")
        .select(
          "id, fecha, cantidad, comprador, comprobante, liquidacion_id, categorias_hacienda(nombre)",
        )
        .is("deleted_at", null),
      rango,
    ),
    acotar(
      supabase
        .from("compras")
        .select("fecha, cantidad, vendedor, comprobante, categorias_hacienda(nombre)")
        .is("deleted_at", null),
      rango,
    ),
  ]);

  const deVentas: FilaMovimiento[] = (ventas ?? []).map((v) => ({
    fecha: v.fecha,
    tipo: ROTULO.venta,
    categoria: uno<{ nombre: string }>(v.categorias_hacienda)?.nombre ?? "—",
    cantidad: -v.cantidad,
    potrero: "—",
    detalle: ["Venta", v.comprador, v.comprobante && `comprobante ${v.comprobante}`]
      .filter(Boolean)
      .join(" · "),
    href: v.liquidacion_id
      ? `/operaciones/liquidaciones/${v.liquidacion_id}`
      : `/operaciones/ventas/${v.id}`,
  }));

  const deCompras: FilaMovimiento[] = (compras ?? []).map((c) => ({
    fecha: c.fecha,
    tipo: ROTULO.compra,
    categoria: uno<{ nombre: string }>(c.categorias_hacienda)?.nombre ?? "—",
    cantidad: c.cantidad,
    potrero: "—",
    detalle: ["Compra", c.vendedor, c.comprobante && `comprobante ${c.comprobante}`]
      .filter(Boolean)
      .join(" · "),
    href: "/operaciones/ventas?tipo=compra",
  }));

  const propios = (data ?? [])
    .filter((m) => m.tipo !== "venta" && m.tipo !== "compra")
    .map((m) => {
    const origen = uno<{ nombre: string }>(m.origen)?.nombre;
    const destino = uno<{ nombre: string }>(m.destino)?.nombre;

    return {
      fecha: m.fecha,
      tipo: ROTULO[m.tipo] ?? m.tipo,
      categoria: uno<{ nombre: string }>(m.categorias_hacienda)?.nombre ?? "—",
      cantidad: m.cantidad,
      // Un traslado se lee "de dónde a dónde"; el resto, dónde ocurrió.
      potrero:
        origen && destino
          ? `${origen} → ${destino}`
          : (destino ?? origen ?? "—"),
      detalle: m.nota,
    };
  });

  return [...propios, ...deVentas, ...deCompras].sort((a, b) =>
    b.fecha.localeCompare(a.fecha),
  );
}

export type FilaPrenez = {
  fecha: string;
  lote: string;
  diagnosticadas: number;
  prenadas: number;
};

export async function traerPrenez(rango: Rango = null): Promise<FilaPrenez[]> {
  const supabase = await crearClienteServidor();
  const consulta = supabase
    .from("prenez")
    .select("fecha, lote_o_categoria, cantidad_diagnosticada, cantidad_prenada")
    .is("deleted_at", null);

  const { data } = await acotar(consulta, rango).order("fecha", {
    ascending: false,
  });

  // Un tacto cargado a medias (se sabe que hubo, falta cuántas) vive en el
  // calendario; acá entran solo los que tienen números, que son los que se
  // pueden promediar.
  return (data ?? [])
    .filter(
      (p) => p.cantidad_diagnosticada !== null && p.cantidad_prenada !== null,
    )
    .map((p) => ({
      fecha: p.fecha,
      lote: p.lote_o_categoria,
      diagnosticadas: p.cantidad_diagnosticada as number,
      prenadas: p.cantidad_prenada as number,
    }));
}

export type FilaDestete = {
  fecha: string;
  lote: string;
  terneros: number;
  pesoPromedio: number;
};

export async function traerDestete(
  rango: Rango = null,
): Promise<FilaDestete[]> {
  const supabase = await crearClienteServidor();
  const consulta = supabase
    .from("destete")
    .select("fecha, cantidad_terneros, peso_promedio")
    .is("deleted_at", null);

  const { data } = await acotar(consulta, rango).order("fecha", {
    ascending: false,
  });

  // Igual que el tacto: sin cantidad de terneros no hay destete que calcular.
  const conDato = (data ?? []).filter((d) => d.cantidad_terneros !== null);
  return conDato.map((d, i) => ({
    fecha: d.fecha,
    // La tabla de destete no guarda lote todavía: la planilla del campo lo
    // trae, el schema no. Hasta entonces, el orden de carga.
    lote: `Lote ${conDato.length - i}`,
    terneros: d.cantidad_terneros as number,
    pesoPromedio: d.peso_promedio === null ? 0 : Number(d.peso_promedio),
  }));
}

/* ----------------------------------------------------------- stock de hoy */

export type FilaStockHoy = {
  categoria: string;
  /** Cabezas del último conteo. */
  contado: number;
  compras: number;
  /** Negativo: bajas por venta. */
  ventas: number;
  /** Nacimientos, muertes y ajustes cargados después del conteo. */
  otros: number;
  hoy: number;
  /** Peso del conteo (pesado o de referencia). Se usa para los kilos de hoy. */
  pesoPromedio: number;
  /** true si ninguna cabeza se pesó: el peso es el de referencia de la categoría. */
  pesoDeReferencia: boolean;
};

/**
 * Cuánto hay hoy: el último conteo más lo que pasó después.
 *
 * El conteo es la foto; las compras, ventas, nacimientos y muertes cargados
 * después la mueven. Así una venta cargada en Operaciones descuenta cabezas
 * sola, sin tener que cargar además un movimiento. Cuando se cuenta de nuevo,
 * el conteo nuevo pasa a ser la base.
 */
export async function traerStockHoy(): Promise<{
  fechaConteo: string | null;
  filas: FilaStockHoy[];
}> {
  const supabase = await crearClienteServidor();
  const fechaConteo = await fechaDelUltimoConteo();
  if (!fechaConteo) return { fechaConteo: null, filas: [] };

  // El peso de referencia es el mismo que usa Producción: el de la categoría
  // en Configuración o, si no está cargado, el default. Con dos fuentes
  // distintas, Stock decía 0 kg mientras Producción calculaba kilos por ha.
  const { traerParametros } = await import("./catalogos");
  const { parametroDe } = await import("@/lib/parametros-categoria");
  const parametros = await traerParametros();

  const [conteo, ventas, compras, movs, categorias] = await Promise.all([
    supabase
      .from("existencias")
      .select("cabezas, peso_promedio, categorias_hacienda(nombre)")
      .eq("fecha", fechaConteo)
      .is("deleted_at", null),
    supabase
      .from("ventas")
      .select("cantidad, categorias_hacienda(nombre)")
      .gt("fecha", fechaConteo)
      .is("deleted_at", null),
    supabase
      .from("compras")
      .select("cantidad, categorias_hacienda(nombre)")
      .gt("fecha", fechaConteo)
      .is("deleted_at", null),
    supabase
      .from("movimientos_hacienda")
      .select("tipo, cantidad, categorias_hacienda(nombre)")
      .gt("fecha", fechaConteo)
      .is("deleted_at", null),
    supabase
      .from("categorias_hacienda")
      .select("nombre, orden, peso_promedio_kg")
      .is("deleted_at", null),
  ]);

  const nombre = (r: unknown) => uno<{ nombre: string }>(r)?.nombre ?? "—";
  const filas = new Map<
    string,
    FilaStockHoy & { kilosContados: number; pesados: number }
  >();
  const fila = (cat: string) => {
    if (!filas.has(cat))
      filas.set(cat, {
        categoria: cat,
        contado: 0,
        compras: 0,
        ventas: 0,
        otros: 0,
        hoy: 0,
        pesoPromedio: 0,
        pesoDeReferencia: true,
        kilosContados: 0,
        pesados: 0,
      });
    return filas.get(cat)!;
  };

  const referencia = new Map(
    (categorias.data ?? []).map((c) => [
      c.nombre,
      parametroDe(c.nombre, parametros).pesoKg,
    ]),
  );

  for (const e of conteo.data ?? []) {
    const f = fila(nombre(e.categorias_hacienda));
    f.contado += e.cabezas;
    if (e.peso_promedio !== null) f.pesados += e.cabezas;
    f.kilosContados +=
      e.cabezas *
      (e.peso_promedio === null
        ? (referencia.get(f.categoria) ?? 0)
        : Number(e.peso_promedio));
  }
  for (const v of ventas.data ?? []) fila(nombre(v.categorias_hacienda)).ventas -= v.cantidad;
  for (const c of compras.data ?? []) fila(nombre(c.categorias_hacienda)).compras += c.cantidad;
  // Traslados no cambian el total; ventas y compras ya vienen de sus tablas.
  for (const m of movs.data ?? []) {
    if (m.tipo === "traslado" || m.tipo === "venta" || m.tipo === "compra") continue;
    fila(nombre(m.categorias_hacienda)).otros += m.cantidad;
  }

  const orden = new Map((categorias.data ?? []).map((c) => [c.nombre, c.orden]));
  return {
    fechaConteo,
    filas: [...filas.values()]
      .map(({ kilosContados, pesados, ...f }) => ({
        ...f,
        pesoDeReferencia: pesados === 0,
        hoy: f.contado + f.compras + f.ventas + f.otros,
        pesoPromedio: f.contado
          ? kilosContados / f.contado
          : (referencia.get(f.categoria) ?? 0),
      }))
      .sort((a, b) => (orden.get(a.categoria) ?? 0) - (orden.get(b.categoria) ?? 0)),
  };
}
