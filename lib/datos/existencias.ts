import { crearClienteServidor } from "@/lib/supabase/servidor";

/**
 * Existencias: los conteos, y la comparación contra lo que dicen los
 * movimientos.
 *
 * Son dos fuentes distintas de la misma verdad y por eso se guardan separadas:
 * el conteo es lo que se contó en el campo, el stock teórico es lo que debería
 * haber según altas y bajas. La diferencia entre los dos NO es ruido —- es
 * mortandad no cargada, terneros no anotados, una venta que nadie registró—- y
 * es lo primero que mira cualquiera que audite el número de cabezas.
 */

export type Conteo = {
  id: string;
  fecha: string;
  tipo: "apertura" | "conteo" | "cierre";
  categoria: string;
  categoriaId: string;
  potrero: string | null;
  cabezas: number;
  pesoPromedio: number | null;
};

export async function traerConteos(hasta?: string): Promise<Conteo[]> {
  const supabase = await crearClienteServidor();
  let consulta = supabase
    .from("existencias")
    .select(
      "id, fecha, tipo, cabezas, peso_promedio, categoria_id, categorias_hacienda(nombre, orden), potreros(nombre)",
    )
    .is("deleted_at", null);

  if (hasta) consulta = consulta.lte("fecha", hasta);

  const { data } = await consulta.order("fecha", { ascending: false });

  return (data ?? []).map((f) => {
    const categoria = f.categorias_hacienda as unknown as {
      nombre: string;
      orden: number;
    } | null;
    const potrero = f.potreros as unknown as { nombre: string } | null;

    return {
      id: f.id,
      fecha: f.fecha,
      tipo: f.tipo as Conteo["tipo"],
      categoria: categoria?.nombre ?? "—",
      categoriaId: f.categoria_id,
      potrero: potrero?.nombre ?? null,
      cabezas: f.cabezas,
      pesoPromedio: f.peso_promedio === null ? null : Number(f.peso_promedio),
    };
  });
}

/** Las fechas en las que hubo conteo, de la más nueva a la más vieja. */
export async function fechasDeConteo(): Promise<
  { fecha: string; tipo: string; cabezas: number }[]
> {
  const conteos = await traerConteos();
  const porFecha = new Map<string, { tipo: string; cabezas: number }>();

  for (const c of conteos) {
    const previo = porFecha.get(c.fecha) ?? { tipo: c.tipo, cabezas: 0 };
    porFecha.set(c.fecha, {
      tipo: c.tipo,
      cabezas: previo.cabezas + c.cabezas,
    });
  }

  return [...porFecha.entries()]
    .map(([fecha, v]) => ({ fecha, ...v }))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

export type FilaReconciliacion = {
  categoria: string;
  /** Lo que había en el conteo anterior. */
  inicial: number;
  /** Altas y bajas cargadas entre los dos conteos. */
  nacimientos: number;
  compras: number;
  ventas: number;
  muertes: number;
  /** Cambios de categoría: bajas en una, altas en otra. Suman cero en total. */
  cambios: number;
  ajustes: number;
  /** Lo que debería haber según los movimientos. */
  teorico: number;
  /** Lo que se contó. */
  contado: number;
  /** Contado menos teórico. Negativo = faltan cabezas. */
  diferencia: number;
};

export type Reconciliacion = {
  desde: string | null;
  hasta: string;
  filas: FilaReconciliacion[];
  totalTeorico: number;
  totalContado: number;
  diferencia: number;
  /** Cuánto pesa la diferencia sobre lo contado. */
  desvio: number;
};

/**
 * Conteo contra movimientos, categoría por categoría.
 *
 * `desde` es el conteo anterior; si no hay, se arranca en cero y la
 * reconciliación mide todo lo cargado hasta la fecha, que sirve igual para
 * detectar un ganado que nunca se dio de alta.
 */
export async function reconciliar(hasta: string): Promise<Reconciliacion> {
  const supabase = await crearClienteServidor();
  const conteos = await traerConteos();

  const fechas = [...new Set(conteos.map((c) => c.fecha))].sort();
  const indice = fechas.indexOf(hasta);
  const desde = indice > 0 ? fechas[indice - 1] : null;

  const contado = new Map<string, number>();
  for (const c of conteos.filter((c) => c.fecha === hasta)) {
    contado.set(c.categoria, (contado.get(c.categoria) ?? 0) + c.cabezas);
  }

  const inicial = new Map<string, number>();
  if (desde) {
    for (const c of conteos.filter((c) => c.fecha === desde)) {
      inicial.set(c.categoria, (inicial.get(c.categoria) ?? 0) + c.cabezas);
    }
  }

  // Los movimientos POSTERIORES al conteo anterior y hasta el nuevo. El día del
  // conteo anterior queda afuera: ese conteo ya lo incluye.
  let consulta = supabase
    .from("movimientos_hacienda")
    .select("tipo, cantidad, fecha, categorias_hacienda(nombre)")
    .is("deleted_at", null)
    .lte("fecha", hasta);

  if (desde) consulta = consulta.gt("fecha", desde);

  // Ventas y compras salen de sus tablas, no de movimientos_hacienda: ahí es
  // donde se cargan. Sin esto, cada venta aparecía como cabezas "que faltan"
  // en el conteo.
  let consultaVentas = supabase
    .from("ventas")
    .select("cantidad, categorias_hacienda(nombre)")
    .is("deleted_at", null)
    .lte("fecha", hasta);
  let consultaCompras = supabase
    .from("compras")
    .select("cantidad, categorias_hacienda(nombre)")
    .is("deleted_at", null)
    .lte("fecha", hasta);
  if (desde) {
    consultaVentas = consultaVentas.gt("fecha", desde);
    consultaCompras = consultaCompras.gt("fecha", desde);
  }

  const [{ data: movimientos }, { data: ventas }, { data: compras }] =
    await Promise.all([consulta, consultaVentas, consultaCompras]);

  const acumulado = new Map<string, FilaReconciliacion>();
  const fila = (categoria: string) => {
    if (!acumulado.has(categoria)) {
      acumulado.set(categoria, {
        categoria,
        inicial: inicial.get(categoria) ?? 0,
        nacimientos: 0,
        compras: 0,
        ventas: 0,
        muertes: 0,
        cambios: 0,
        ajustes: 0,
        teorico: 0,
        contado: contado.get(categoria) ?? 0,
        diferencia: 0,
      });
    }
    return acumulado.get(categoria)!;
  };

  for (const categoria of new Set([...inicial.keys(), ...contado.keys()])) {
    fila(categoria);
  }

  for (const m of movimientos ?? []) {
    const categoria =
      (m.categorias_hacienda as unknown as { nombre: string } | null)?.nombre ??
      "—";
    const f = fila(categoria);
    const cantidad = Number(m.cantidad);

    // El traslado mueve de potrero, no cambia el total del campo. Ventas y
    // compras se cuentan abajo, desde sus tablas: acá se ignoran para no
    // contarlas dos veces.
    if (m.tipo === "traslado" || m.tipo === "venta" || m.tipo === "compra")
      continue;
    if (m.tipo === "nacimiento") f.nacimientos += cantidad;
    else if (m.tipo === "muerte") f.muertes += cantidad;
    else if (m.tipo === "recategorizacion") f.cambios += cantidad;
    else f.ajustes += cantidad;
  }

  const nombreDe = (r: unknown) =>
    (Array.isArray(r) ? r[0] : (r as { nombre: string } | null))?.nombre ?? "—";
  for (const v of ventas ?? []) fila(nombreDe(v.categorias_hacienda)).ventas -= Number(v.cantidad);
  for (const c of compras ?? []) fila(nombreDe(c.categorias_hacienda)).compras += Number(c.cantidad);

  const filas = [...acumulado.values()].map((f) => {
    const teorico =
      f.inicial +
      f.nacimientos +
      f.compras +
      f.ventas +
      f.muertes +
      f.cambios +
      f.ajustes;
    return { ...f, teorico, diferencia: f.contado - teorico };
  });

  const totalTeorico = filas.reduce((a, f) => a + f.teorico, 0);
  const totalContado = filas.reduce((a, f) => a + f.contado, 0);

  return {
    desde,
    hasta,
    filas: filas.sort((a, b) => b.contado - a.contado),
    totalTeorico,
    totalContado,
    diferencia: totalContado - totalTeorico,
    desvio: totalContado > 0 ? (totalContado - totalTeorico) / totalContado : 0,
  };
}
