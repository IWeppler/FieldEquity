import { crearClienteServidor } from "@/lib/supabase/servidor";
import type { Campo } from "@/lib/dominio";
import type { ParametroCategoria } from "@/lib/parametros-categoria";
import type { UsoEstablecimiento } from "@/lib/superficie";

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
 * Los catálogos, leídos de la base.
 *
 * Hasta acá las pantallas leían `lib/fixtures.ts`: se podían importar cinco
 * años y no cambiaba un solo número. Todo lo de este directorio existe para
 * cerrar ese circuito —- una sola forma de leer, la misma que escribe la
 * importación.
 *
 * Cada función devuelve la forma que ya esperan los componentes, así el mapeo
 * de la base a la app vive en un solo lugar y no desparramado por las páginas.
 */

export type CategoriaHacienda = {
  id: string;
  nombre: string;
  orden: number;
  pesoPromedioKg: number | null;
  equivalenteVaca: number | null;
};

export async function traerCategorias(): Promise<CategoriaHacienda[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("categorias_hacienda")
    .select("id, nombre, orden, peso_promedio_kg, equivalente_vaca")
    .is("deleted_at", null)
    .order("orden");

  return (data ?? []).map((c) => ({
    id: c.id,
    nombre: c.nombre,
    orden: c.orden,
    pesoPromedioKg:
      c.peso_promedio_kg === null ? null : Number(c.peso_promedio_kg),
    equivalenteVaca:
      c.equivalente_vaca === null ? null : Number(c.equivalente_vaca),
  }));
}

/**
 * Los parámetros agronómicos en la forma que consume `lib/agronomia`.
 *
 * La liquidez y los meses a venta todavía no viven en la base: salen del
 * default por nombre de categoría. Es lo próximo que hay que subir.
 */
export async function traerParametros(): Promise<ParametroCategoria[]> {
  const { PARAMETROS_POR_DEFECTO, parametroDe } =
    await import("@/lib/parametros-categoria");
  const categorias = await traerCategorias();
  if (categorias.length === 0) return PARAMETROS_POR_DEFECTO;

  return categorias.map((c) => {
    const base = parametroDe(c.nombre);
    return {
      categoria: c.nombre,
      pesoKg: c.pesoPromedioKg ?? base.pesoKg,
      equivalenteVaca: c.equivalenteVaca ?? base.equivalenteVaca,
      liquidez: base.liquidez,
      mesesAVenta: base.mesesAVenta,
    };
  });
}

export type Potrero = { id: string; nombre: string; hectareas: number | null };

export async function traerPotreros(): Promise<Potrero[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("potreros")
    .select("id, nombre, hectareas")
    .is("deleted_at", null)
    .order("nombre");

  return (data ?? []).map((p) => ({
    id: p.id,
    nombre: p.nombre,
    hectareas: p.hectareas === null ? null : Number(p.hectareas),
  }));
}

export type RubroGasto = {
  id: string;
  nombre: string;
  /** "Fijo" | "Variable" — la base los guarda en minúscula. */
  tipo: string;
  naturaleza: string;
};

/** De "fijo" a "Fijo": la base guarda el valor, la pantalla muestra el rótulo. */
export const rotularTipo = (tipo: string) =>
  tipo.charAt(0).toUpperCase() + tipo.slice(1);

export async function traerRubrosGasto(): Promise<RubroGasto[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("categorias_gasto")
    .select("id, nombre, tipo, naturaleza")
    .is("deleted_at", null)
    .order("nombre");

  return (data ?? []).map((r) => ({
    id: r.id,
    nombre: r.nombre,
    tipo: rotularTipo(r.tipo),
    naturaleza: r.naturaleza,
  }));
}

/** Los campos. Cada fila de `establecimiento` es un campo, no la empresa. */
export async function traerCampos(): Promise<Campo[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("establecimiento")
    .select(
      "id, nombre, ubicacion, hectareas, hectareas_arrendadas, renta_por_hectarea, valor_por_hectarea, tasado_al",
    )
    .is("deleted_at", null)
    .order("created_at");

  return (data ?? []).map((c) => ({
    id: c.id,
    nombre: c.nombre,
    ubicacion: c.ubicacion,
    hectareas: c.hectareas === null ? null : Number(c.hectareas),
    hectareasArrendadas: Number(c.hectareas_arrendadas ?? 0),
    rentaPorHectarea:
      c.renta_por_hectarea === null ? null : Number(c.renta_por_hectarea),
    valorPorHectarea:
      c.valor_por_hectarea === null ? null : Number(c.valor_por_hectarea),
    tasadoAl: c.tasado_al,
  }));
}

export type ParametrosSistema = {
  fuenteConversion: string;
  /** De dónde sale el precio de la mercadería que indexa el alquiler. */
  fuentePrecioCommodity: string;
  /** Con qué mes abre el ejercicio ganadero. */
  mesInicioEjercicio: number;
  /** EV/ha que aguanta el campo. Null mientras nadie lo cargue. */
  receptividadEvHa: number | null;
};

/** Fila única: el criterio de conversión y la renta contra la que se compara. */
export async function traerParametrosSistema(): Promise<ParametrosSistema> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("parametros_sistema")
    .select(
      "fuente_conversion, receptividad_ev_ha, fuente_precio_commodity, mes_inicio_ejercicio",
    )
    .limit(1)
    .maybeSingle();

  return {
    fuenteConversion: data?.fuente_conversion ?? "oficial",
    fuentePrecioCommodity: data?.fuente_precio_commodity ?? "Rosario",
    mesInicioEjercicio: data?.mes_inicio_ejercicio ?? 7,
    receptividadEvHa:
      data?.receptividad_ev_ha === null ||
      data?.receptividad_ev_ha === undefined
        ? null
        : Number(data.receptividad_ev_ha),
  };
}

/** Precio de referencia por categoría: el más reciente de cada una. */
export async function traerPreciosReferencia(): Promise<
  { categoria: string; usdPorKg: number; fecha: string }[]
> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("precios_referencia")
    .select("precio_por_kg, fecha, categorias_hacienda(nombre)")
    .is("deleted_at", null)
    .order("fecha", { ascending: false });

  const vistos = new Set<string>();
  const salida: { categoria: string; usdPorKg: number; fecha: string }[] = [];

  for (const fila of data ?? []) {
    const categoria = uno<{ nombre: string }>(fila.categorias_hacienda)?.nombre;
    if (!categoria || vistos.has(categoria)) continue;
    vistos.add(categoria);
    salida.push({
      categoria,
      usdPorKg: Number(fila.precio_por_kg),
      fecha: fila.fecha,
    });
  }

  return salida;
}

export type Comprador = { id: string; nombre: string; tipo: string };

/**
 * Quién compra.
 *
 * Existía solo como texto adentro de cada venta, y así "Frig. Rioplatense" y
 * "Frigorífico Rioplatense" eran dos clientes: la concentración de comprador
 * —- que es riesgo de crédito —- salía repartida entre fantasmas.
 */
export async function traerCompradores(): Promise<Comprador[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("compradores")
    .select("id, nombre, tipo")
    .is("deleted_at", null)
    .order("nombre");

  return (data ?? []).map((c) => ({
    id: c.id,
    nombre: c.nombre,
    tipo: c.tipo,
  }));
}

/** El historial de uso de cada campo: qué sostuvo hacienda y cuándo. */
export async function traerUsos(): Promise<UsoEstablecimiento[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("establecimiento_uso")
    .select(
      "establecimiento_id, desde, hasta, uso, superficie_ha, canon_usd_ha, establecimiento(nombre)",
    )
    .is("deleted_at", null)
    .order("desde");

  return (data ?? []).map((u) => ({
    establecimientoId: u.establecimiento_id,
    campo: uno<{ nombre: string }>(u.establecimiento)?.nombre ?? "—",
    desde: u.desde,
    hasta: u.hasta,
    uso: u.uso as UsoEstablecimiento["uso"],
    superficieHa: Number(u.superficie_ha),
    canonUsdHa: u.canon_usd_ha === null ? null : Number(u.canon_usd_ha),
  }));
}

/** La receptividad declarada de cada campo, por id. */
export async function traerReceptividades(): Promise<
  Map<string, number | null>
> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("establecimiento")
    .select("id, receptividad_ev_ha")
    .is("deleted_at", null);

  return new Map(
    (data ?? []).map((e) => [
      e.id,
      e.receptividad_ev_ha === null ? null : Number(e.receptividad_ev_ha),
    ]),
  );
}

export type Tasacion = {
  id: string;
  establecimientoId: string;
  campo: string;
  fecha: string;
  valorPorHectarea: number;
  fuente: string | null;
};

/**
 * El historial de tasaciones, por campo.
 *
 * Cuánto valía la hectárea en cada fecha. Es lo que permite decir cuánto se
 * apreció la tierra en un ejercicio sin que nadie cargue el capital de apertura
 * a mano: se lee la tasación vigente al abrir y la vigente al cerrar.
 */
export async function traerTasaciones(): Promise<Tasacion[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("tasacion")
    .select(
      "id, establecimiento_id, fecha, valor_por_hectarea, fuente, establecimiento(nombre)",
    )
    .is("deleted_at", null)
    .order("fecha", { ascending: false });

  return (data ?? []).map((t) => ({
    id: t.id,
    establecimientoId: t.establecimiento_id,
    campo: uno<{ nombre: string }>(t.establecimiento)?.nombre ?? "—",
    fecha: t.fecha,
    valorPorHectarea: Number(t.valor_por_hectarea),
    fuente: t.fuente,
  }));
}

/**
 * Cuánto valía la tierra a una fecha.
 *
 * Por campo, la tasación vigente ese día: la última anterior o igual. Un campo
 * sin tasación a esa altura no suma —- mejor un capital incompleto y dicho que
 * uno completado con el valor de hoy, que inventaría apreciación.
 */
export function valorDeLaTierraAl(
  fecha: string,
  tasaciones: readonly Tasacion[],
  campos: readonly { id: string; hectareas: number | null }[],
): { valor: number; camposSinTasar: number } {
  let valor = 0;
  let sinTasar = 0;

  for (const campo of campos) {
    const vigente = tasaciones
      .filter((t) => t.establecimientoId === campo.id && t.fecha <= fecha)
      .sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0];

    if (!vigente) {
      sinTasar++;
      continue;
    }
    valor += vigente.valorPorHectarea * (campo.hectareas ?? 0);
  }

  return { valor, camposSinTasar: sinTasar };
}
