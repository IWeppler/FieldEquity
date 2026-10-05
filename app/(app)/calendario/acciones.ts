"use server";

import { revalidatePath } from "next/cache";

import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";

/**
 * Calendario: anotar lo que pasó en el campo, aunque sea a medias.
 *
 * La regla es que un dato incompleto se guarda igual y queda marcado. Es
 * preferible "destete 2024, fecha aproximada, falta cuántos terneros" que no
 * tener nada: lo primero se puede completar después, lo segundo se olvida.
 */

export type Resultado = { ok: true } | { error: string };

const SIN_PERMISO = "No tenés permiso para cargar eventos.";

const TIPOS = [
  "destete",
  "tacto",
  "servicio",
  "sanidad",
  "venta",
  "cobro",
  "pago",
  "compra",
  "conteo",
  "otro",
] as const;
export type TipoEvento = (typeof TIPOS)[number];

async function guardia() {
  const { rol } = await sesionActual();
  if (!puedeEscribir(rol)) return null;
  return await crearClienteServidor();
}

const listo = (): Resultado => {
  revalidatePath("/calendario");
  revalidatePath("/operaciones/revision");
  revalidatePath("/dashboard");
  return { ok: true };
};

export type NuevoEvento = {
  fecha: string;
  tipo: TipoEvento;
  titulo: string;
  detalle?: string;
  estado: "registrado" | "pedir_dato" | "estimado";
  pregunta?: string;
  campo?: string;
};

export async function crearEvento(e: NuevoEvento): Promise<Resultado> {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };
  if (!e.fecha)
    return {
      error:
        "Falta la fecha. Si no se sabe, poné una aproximada y marcalo como estimado.",
    };
  if (!e.titulo.trim())
    return {
      error: "Falta un título corto: “Destete 2024”, “Vacunación aftosa”.",
    };
  if (!TIPOS.includes(e.tipo)) return { error: "Tipo de evento desconocido." };

  const { error } = await supabase.from("eventos_campo").insert({
    fecha: e.fecha,
    tipo: e.tipo,
    titulo: e.titulo.trim(),
    detalle: e.detalle?.trim() || null,
    estado: e.estado,
    pregunta: e.pregunta?.trim() || null,
    campo: e.campo?.trim() || null,
  });

  if (error) return { error: error.message };
  return listo();
}

/** Datos opcionales que se pueden cargar al contestar un destete o un tacto. */
export type DatosRespuesta = {
  fecha?: string;
  /** Tacto: vacas revisadas. */
  revisadas?: number | null;
  /** Tacto: vacas preñadas. */
  prenadas?: number | null;
  /** Destete: terneros destetados. */
  terneros?: number | null;
  /** Destete: peso promedio en kg. */
  pesoPromedio?: number | null;
};

/**
 * Anota lo que contestó el campo.
 *
 * Si el evento es un destete o un tacto y vienen números, además se crea la
 * fila en la tabla de verdad —- la que leen producción y el dashboard —-
 * marcada como confirmada o estimada según lo que se sepa. Los números que
 * falten quedan vacíos: no se inventan.
 */
export async function responderEvento(
  id: string,
  respuesta: string,
  datos: DatosRespuesta = {},
): Promise<Resultado> {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { data: ev, error: errorLectura } = await supabase
    .from("eventos_campo")
    .select("id, tipo, fecha, titulo")
    .eq("id", id)
    .maybeSingle();
  if (errorLectura || !ev)
    return { error: errorLectura?.message ?? "No se encontró el evento." };

  const fecha = datos.fecha || ev.fecha;
  const completos =
    ev.tipo === "tacto"
      ? datos.revisadas != null && datos.prenadas != null
      : ev.tipo === "destete"
        ? datos.terneros != null
        : true;

  if (
    ev.tipo === "tacto" &&
    (datos.revisadas != null || datos.prenadas != null)
  ) {
    if (
      datos.revisadas != null &&
      datos.prenadas != null &&
      datos.prenadas > datos.revisadas
    )
      return { error: "Las preñadas no pueden ser más que las revisadas." };
    const { error } = await supabase.from("prenez").insert({
      fecha,
      lote_o_categoria: "Vacas de cría (ganado general)",
      cantidad_diagnosticada: datos.revisadas ?? null,
      cantidad_prenada: datos.prenadas ?? null,
      estado: completos ? "confirmado" : "estimado",
      nota: `Cargado desde el calendario: ${ev.titulo}. ${respuesta}`.trim(),
    });
    if (error) return { error: error.message };
  }

  if (
    ev.tipo === "destete" &&
    (datos.terneros != null || datos.pesoPromedio != null)
  ) {
    const { error } = await supabase.from("destete").insert({
      fecha,
      cantidad_terneros: datos.terneros ?? null,
      peso_promedio: datos.pesoPromedio ?? null,
      estado: completos ? "confirmado" : "estimado",
      nota: `Cargado desde el calendario: ${ev.titulo}. ${respuesta}`.trim(),
    });
    if (error) return { error: error.message };
  }

  const { error } = await supabase
    .from("eventos_campo")
    .update({
      fecha,
      respuesta: respuesta.trim() || null,
      estado: completos ? "registrado" : "estimado",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return { error: error.message };
  return listo();
}
