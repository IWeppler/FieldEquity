import "server-only";

import { crearClienteServidor } from "@/lib/supabase/servidor";
import type { Campo } from "@/lib/fixtures";
import type { ParametroCategoria } from "@/lib/parametros-categoria";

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
    pesoPromedioKg: c.peso_promedio_kg === null ? null : Number(c.peso_promedio_kg),
    equivalenteVaca: c.equivalente_vaca === null ? null : Number(c.equivalente_vaca),
  }));
}

/**
 * Los parámetros agronómicos en la forma que consume `lib/agronomia`.
 *
 * La liquidez y los meses a venta todavía no viven en la base: salen del
 * default por nombre de categoría. Es lo próximo que hay que subir.
 */
export async function traerParametros(): Promise<ParametroCategoria[]> {
  const { PARAMETROS_POR_DEFECTO, parametroDe } = await import(
    "@/lib/parametros-categoria"
  );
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
  rentaReferenciaUsdHa: number | null;
};

/** Fila única: el criterio de conversión y la renta contra la que se compara. */
export async function traerParametrosSistema(): Promise<ParametrosSistema> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("parametros_sistema")
    .select("fuente_conversion, renta_referencia_usd_ha")
    .limit(1)
    .maybeSingle();

  return {
    fuenteConversion: data?.fuente_conversion ?? "oficial",
    rentaReferenciaUsdHa:
      data?.renta_referencia_usd_ha === null ||
      data?.renta_referencia_usd_ha === undefined
        ? null
        : Number(data.renta_referencia_usd_ha),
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
    const categoria = (fila.categorias_hacienda as { nombre: string } | null)
      ?.nombre;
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
