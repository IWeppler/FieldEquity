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
};

const ROTULO: Record<string, string> = {
  nacimiento: "Nacimiento",
  compra: "Compra",
  venta: "Venta",
  muerte: "Muerte",
  traslado: "Traslado",
  ajuste: "Ajuste",
};

export async function traerMovimientos(
  rango: Rango = null,
): Promise<FilaMovimiento[]> {
  const supabase = await crearClienteServidor();
  const consulta = supabase
    .from("movimientos_hacienda")
    .select(
      "fecha, tipo, cantidad, categorias_hacienda(nombre), origen:potrero_origen_id(nombre), destino:potrero_destino_id(nombre)",
    )
    .is("deleted_at", null);

  const { data } = await acotar(consulta, rango).order("fecha", {
    ascending: false,
  });

  return (data ?? []).map((m) => {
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
    };
  });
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

  return (data ?? []).map((p) => ({
    fecha: p.fecha,
    lote: p.lote_o_categoria,
    diagnosticadas: p.cantidad_diagnosticada,
    prenadas: p.cantidad_prenada,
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

  return (data ?? []).map((d, i) => ({
    fecha: d.fecha,
    // La tabla de destete no guarda lote todavía: la planilla del campo lo
    // trae, el schema no. Hasta entonces, el orden de carga.
    lote: `Lote ${(data?.length ?? 0) - i}`,
    terneros: d.cantidad_terneros,
    pesoPromedio: d.peso_promedio === null ? 0 : Number(d.peso_promedio),
  }));
}
