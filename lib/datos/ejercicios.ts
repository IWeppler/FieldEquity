import { crearClienteServidor } from "@/lib/supabase/servidor";

/**
 * Los ejercicios, con su rango de fechas y su capital de apertura.
 *
 * El selector de arriba del dashboard cambiaba un `useState` y no filtraba
 * nada: se elegía 2022/23 y los números seguían siendo los del ejercicio
 * corriente. Acá está lo que hace falta para que filtre de verdad —- el rango
 * de fechas —- y lo que hace falta para que el retorno de un ejercicio viejo
 * signifique algo: el capital con el que ese ejercicio arrancó.
 */

export type Ejercicio = {
  etiqueta: string;
  desde: string;
  hasta: string;
  cerradoAl: string | null;
  nota: string | null;
  /** Tasación de la tierra al abrir. Null mientras nadie la cargue. */
  valorCampoInicial: number | null;
  /** Valuación del ganado al abrir. */
  haciendaInicial: number | null;
};

export async function traerEjercicios(): Promise<Ejercicio[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("ejercicios")
    .select(
      "etiqueta, desde, hasta, cerrado_al, nota, valor_campo_inicial, hacienda_inicial",
    )
    .is("deleted_at", null)
    .order("desde", { ascending: false });

  return (data ?? []).map((e) => ({
    etiqueta: e.etiqueta,
    desde: e.desde,
    hasta: e.hasta,
    cerradoAl: e.cerrado_al,
    nota: e.nota,
    valorCampoInicial:
      e.valor_campo_inicial === null ? null : Number(e.valor_campo_inicial),
    haciendaInicial:
      e.hacienda_inicial === null ? null : Number(e.hacienda_inicial),
  }));
}

/**
 * Cuál se está mirando.
 *
 * Sale de la URL para que el ejercicio elegido sobreviva a un refresh y se
 * pueda mandar por mensaje: "mirá el 2023/24" tiene que ser un link. Si el
 * parámetro no coincide con ninguno, gana el más reciente en vez de mostrar una
 * pantalla vacía.
 */
export function ejercicioElegido(
  ejercicios: Ejercicio[],
  param: string | string[] | undefined,
): Ejercicio | null {
  if (ejercicios.length === 0) return null;
  const buscado = Array.isArray(param) ? param[0] : param;
  return ejercicios.find((e) => e.etiqueta === buscado) ?? ejercicios[0];
}

/** El rango que consumen los listados. */
export const rangoDe = (e: Ejercicio | null) =>
  e ? { desde: e.desde, hasta: e.hasta } : null;
