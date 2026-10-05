import { crearClienteServidor } from "@/lib/supabase/servidor";
import { estadoDeCuota } from "@/lib/cuotas";

/**
 * Notificaciones: lo que conviene mirar hoy.
 *
 * No se guardan como filas: se calculan de los mismos datos que usan
 * Cobranzas y el Calendario, con la misma regla de cuotas. Así nunca dicen
 * algo distinto de lo que muestran esas pantallas. Lo único guardado es qué
 * leyó cada usuario, por una clave que no cambia mientras el hecho sea el
 * mismo (si una cuota pasa de "por acreditar" a "demorada", es otra clave y
 * vuelve a avisar).
 *
 * Cuando se sume el mail, sale de acá: la misma lista, a los dos.
 */

export type NivelNotificacion = "info" | "aviso" | "alerta";

export type Notificacion = {
  clave: string;
  nivel: NivelNotificacion;
  titulo: string;
  cuerpo: string;
  href: string;
  /** Fecha del hecho, para ordenar y mostrar. */
  fecha: string;
  leida: boolean;
};

/** Cuántos días antes de una cuota se avisa que vence. */
const AVISO_PREVIO_DIAS = 3;
/** Eventos del calendario que se avisan: los de esta ventana alrededor de hoy. */
const VENTANA_EVENTOS_DIAS = 7;

const iso = (d: Date) => d.toISOString().slice(0, 10);
const masDias = (base: string, n: number) => {
  const d = new Date(`${base}T12:00:00`);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const ddmm = (f: string) => f.split("-").reverse().join("/");
const pesos = (v: number) =>
  `$ ${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(v)}`;

export async function traerNotificaciones(
  usuarioId: string | null,
): Promise<Notificacion[]> {
  if (!usuarioId) return [];
  const supabase = await crearClienteServidor();
  const hoy = iso(new Date());

  const [cuotas, eventos, pendientes, leidas] = await Promise.all([
    supabase
      .from("vencimientos")
      .select(
        "id, fecha, importe, cobrado_el, demorada, demorada_el, demorada_nota, liquidaciones(id, numero)",
      )
      .is("deleted_at", null)
      .is("cobrado_el", null)
      .gte("fecha", masDias(hoy, -60))
      .lte("fecha", masDias(hoy, AVISO_PREVIO_DIAS)),
    supabase
      .from("eventos_campo")
      .select("id, fecha, tipo, titulo, estado")
      .is("deleted_at", null)
      .neq("estado", "pedir_dato")
      .gte("fecha", masDias(hoy, -VENTANA_EVENTOS_DIAS))
      .lte("fecha", masDias(hoy, VENTANA_EVENTOS_DIAS)),
    supabase
      .from("eventos_campo")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .eq("estado", "pedir_dato"),
    supabase
      .from("notificaciones_leidas")
      .select("clave")
      .eq("usuario_id", usuarioId),
  ]);

  const yaLeidas = new Set((leidas.data ?? []).map((l) => l.clave));
  const lista: Omit<Notificacion, "leida">[] = [];

  // Las demoradas se avisan aunque sean viejas: son deuda.
  const { data: demoradasViejas } = await supabase
    .from("vencimientos")
    .select("id, fecha, importe, cobrado_el, demorada, demorada_el, demorada_nota, liquidaciones(id, numero)")
    .is("deleted_at", null)
    .eq("demorada", true)
    .is("cobrado_el", null)
    .lt("fecha", masDias(hoy, -60));

  for (const c of [...(cuotas.data ?? []), ...(demoradasViejas ?? [])]) {
    const liq = (Array.isArray(c.liquidaciones) ? c.liquidaciones[0] : c.liquidaciones) as
      | { id: string; numero: string }
      | null;
    const e = estadoDeCuota(
      { fecha: c.fecha, cobradoEl: c.cobrado_el, demorada: Boolean(c.demorada) },
      hoy,
    );
    const donde = liq ? `liquidación ${liq.numero}` : "una liquidación";
    const href = liq ? `/operaciones/liquidaciones/${liq.id}` : "/operaciones/cobranzas";
    const monto = pesos(Number(c.importe));

    if (e.estado === "por_vencer") {
      lista.push({
        clave: `cuota:${c.id}:vence`,
        nivel: "info",
        titulo: `Vence una cuota el ${ddmm(c.fecha)}`,
        cuerpo: `${monto} de la ${donde}.`,
        href,
        fecha: c.fecha,
      });
    } else if (e.estado === "por_acreditar") {
      lista.push({
        clave: `cuota:${c.id}:acreditar`,
        nivel: "aviso",
        titulo: `Venció una cuota: ${monto}`,
        cuerpo: `De la ${donde}, el ${ddmm(c.fecha)}. Si no entró, avisalo antes del ${ddmm(e.seAsumeEl!)}: después se da por cobrada.`,
        href,
        fecha: c.fecha,
      });
    } else if (e.estado === "demorada") {
      lista.push({
        clave: `cuota:${c.id}:demorada:${c.demorada_el ?? ""}`,
        nivel: "alerta",
        titulo: `Cuota demorada: ${monto}`,
        cuerpo: `De la ${donde}, venció el ${ddmm(c.fecha)} (hace ${e.diasVencida} días).${c.demorada_nota ? ` ${c.demorada_nota}` : ""} Cuando entre, marcala cobrada.`,
        href,
        fecha: c.fecha,
      });
    }
  }

  for (const ev of eventos.data ?? []) {
    lista.push({
      clave: `evento:${ev.id}:${ev.fecha}`,
      nivel: "info",
      titulo: ev.fecha >= hoy ? `Próximo: ${ev.titulo}` : ev.titulo,
      cuerpo: `${ev.fecha >= hoy ? "Está previsto para el" : "Fue el"} ${ddmm(ev.fecha)}.`,
      href: `/calendario?mes=${ev.fecha.slice(0, 7)}&dia=${ev.fecha}`,
      fecha: ev.fecha,
    });
  }

  // Los datos que faltan pedir, en una sola: vuelve a avisar si cambia la
  // cantidad (se sumó uno nuevo o se resolvió alguno).
  const n = pendientes.count ?? 0;
  if (n > 0) {
    lista.push({
      clave: `pendientes:${n}`,
      nivel: "info",
      titulo: `${n} ${n === 1 ? "dato" : "datos"} para pedirle a Nicolás`,
      cuerpo: "Destetes, tactos y otros datos que faltan, con la pregunta ya escrita.",
      href: "/calendario",
      fecha: hoy,
    });
  }

  const orden: Record<NivelNotificacion, number> = { alerta: 0, aviso: 1, info: 2 };
  return lista
    .map((x) => ({ ...x, leida: yaLeidas.has(x.clave) }))
    .sort(
      (a, b) =>
        Number(a.leida) - Number(b.leida) ||
        orden[a.nivel] - orden[b.nivel] ||
        b.fecha.localeCompare(a.fecha),
    );
}
