import { crearClienteServidor } from "@/lib/supabase/servidor";
import { estadoDeCuota } from "@/lib/cuotas";

/**
 * Todo lo que pasó en el campo, en una sola línea de tiempo.
 *
 * Las ventas, cuotas, tactos, destetes y conteos ya viven en sus tablas y se
 * leen de ahí: el calendario no los duplica. Lo que agrega `eventos_campo` es
 * lo demás —- sanidad, servicio, pagos —- y los HUECOS: un destete del que no
 * se sabe nada es un evento con la pregunta para el encargado.
 */

export type OrigenEvento =
  | "evento"
  | "venta"
  | "cuota"
  | "tacto"
  | "destete"
  | "conteo";

export type EstadoEvento =
  | "registrado"
  | "estimado"
  | "pedir_dato"
  /** Cuota que todavía no vence. */
  | "por_vencer"
  /** Cuota vencida hace menos del margen: se espera que se acredite. */
  | "por_acreditar"
  /** Cuota que alguien avisó que no entró. */
  | "demorada";

export type EventoCalendario = {
  id: string;
  fecha: string;
  tipo: string;
  titulo: string;
  detalle: string | null;
  estado: EstadoEvento;
  pregunta: string | null;
  respuesta: string | null;
  origen: OrigenEvento;
  /** A dónde lleva el evento, si tiene una pantalla propia. */
  href: string | null;
};

export { ROTULO_TIPO } from "@/lib/calendario-rotulos";

const pesos = (v: number) =>
  `$ ${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(v)}`;

export async function traerCalendario(): Promise<EventoCalendario[]> {
  const supabase = await crearClienteServidor();
  const hoy = new Date().toISOString().slice(0, 10);

  const [eventos, liqs, ventasSueltas, cuotas, tactos, destetes, conteos] =
    await Promise.all([
      supabase
        .from("eventos_campo")
        .select("id, fecha, tipo, titulo, detalle, estado, pregunta, respuesta")
        .is("deleted_at", null),
      supabase
        .from("liquidaciones")
        .select(
          "id, numero, fecha_operacion, cabezas, remate, titular, ventas(cantidad, deleted_at, categorias_hacienda(nombre))",
        )
        .is("deleted_at", null),
      supabase
        .from("ventas")
        .select("id, fecha, cantidad, comprador, categorias_hacienda(nombre)")
        .is("deleted_at", null)
        .is("liquidacion_id", null),
      supabase
        .from("vencimientos")
        .select("id, fecha, importe, cobrado_el, demorada, demorada_nota, liquidaciones(id, numero)")
        .is("deleted_at", null),
      supabase
        .from("prenez")
        .select("id, fecha, lote_o_categoria, cantidad_diagnosticada, cantidad_prenada, estado")
        .is("deleted_at", null),
      supabase
        .from("destete")
        .select("id, fecha, cantidad_terneros, peso_promedio, estado")
        .is("deleted_at", null),
      supabase
        .from("existencias")
        .select("fecha, cabezas, tipo")
        .is("deleted_at", null),
    ]);

  const uno = <T,>(r: unknown): T | null =>
    (Array.isArray(r) ? (r[0] ?? null) : (r ?? null)) as T | null;

  const lista: EventoCalendario[] = [];

  for (const e of eventos.data ?? []) {
    lista.push({
      id: e.id,
      fecha: e.fecha,
      tipo: e.tipo,
      titulo: e.titulo,
      detalle: e.detalle,
      estado: e.estado as EstadoEvento,
      pregunta: e.pregunta,
      respuesta: e.respuesta,
      origen: "evento",
      href: null,
    });
  }

  for (const l of liqs.data ?? []) {
    const lineas = (
      (l.ventas ?? []) as {
        cantidad: number;
        deleted_at: string | null;
        categorias_hacienda: unknown;
      }[]
    ).filter((v) => !v.deleted_at);
    const cats = [
      ...new Set(
        lineas.map(
          (v) => uno<{ nombre: string }>(v.categorias_hacienda)?.nombre ?? "—",
        ),
      ),
    ].join(", ");
    const propias = lineas.reduce((a, v) => a + v.cantidad, 0);
    lista.push({
      id: `liq-${l.id}`,
      fecha: l.fecha_operacion,
      tipo: "venta",
      titulo:
        propias > 0
          ? `Venta · ${propias} ${cats.toLowerCase()}`
          : `Venta a nombre de ${l.titular}`,
      detalle: `${l.remate ?? "Remate"} · ${l.numero}`,
      estado: "registrado",
      pregunta: null,
      respuesta: null,
      origen: "venta",
      href: `/operaciones/liquidaciones/${l.id}`,
    });
  }

  for (const v of ventasSueltas.data ?? []) {
    const cat = uno<{ nombre: string }>(v.categorias_hacienda)?.nombre ?? "—";
    lista.push({
      id: `venta-${v.id}`,
      fecha: v.fecha,
      tipo: "venta",
      titulo: `Venta · ${v.cantidad} ${cat.toLowerCase()}`,
      detalle: `${v.comprador ?? "Comprador sin anotar"} · sin comprobante`,
      estado: "registrado",
      pregunta: null,
      respuesta: null,
      origen: "venta",
      href: `/operaciones/ventas/${v.id}`,
    });
  }

  // Misma regla que Cobranzas (lib/cuotas): pasado el margen se da por
  // cobrada; solo es deuda lo que alguien marcó demorado.
  for (const c of cuotas.data ?? []) {
    const liq = uno<{ id: string; numero: string }>(c.liquidaciones);
    const e = estadoDeCuota(
      { fecha: c.fecha, cobradoEl: c.cobrado_el, demorada: Boolean(c.demorada) },
      hoy,
    );
    const ddmm = (iso: string) => iso.split("-").reverse().join("/");
    lista.push({
      id: `cuota-${c.id}`,
      fecha: c.fecha,
      tipo: "cobro",
      titulo: `Cobro de cuota · ${pesos(Number(c.importe))}`,
      detalle: [
        liq ? `Liquidación ${liq.numero}` : null,
        e.estado === "por_acreditar"
          ? `se da por cobrada el ${ddmm(e.seAsumeEl!)}`
          : null,
        c.demorada_nota,
      ]
        .filter(Boolean)
        .join(" · ") || null,
      estado:
        e.estado === "cobrada"
          ? "registrado"
          : e.estado === "demorada"
            ? "demorada"
            : e.estado,
      pregunta: null,
      respuesta:
        e.estado === "cobrada"
          ? e.asumida
            ? "Cobrada (asumida)"
            : `Cobrada el ${ddmm(c.cobrado_el!)}`
          : null,
      origen: "cuota",
      href: liq ? `/operaciones/liquidaciones/${liq.id}` : null,
    });
  }

  for (const t of tactos.data ?? []) {
    const r = t.cantidad_diagnosticada;
    const p = t.cantidad_prenada;
    lista.push({
      id: `tacto-${t.id}`,
      fecha: t.fecha,
      tipo: "tacto",
      titulo: "Tacto",
      detalle:
        r != null && p != null
          ? `${t.lote_o_categoria}: ${p} preñadas de ${r} (${Math.round((p / r) * 100)}%)`
          : `${t.lote_o_categoria}: faltan datos`,
      estado: t.estado === "confirmado" ? "registrado" : "estimado",
      pregunta: null,
      respuesta: null,
      origen: "tacto",
      href: "/hacienda/produccion",
    });
  }

  for (const d of destetes.data ?? []) {
    lista.push({
      id: `destete-${d.id}`,
      fecha: d.fecha,
      tipo: "destete",
      titulo: "Destete",
      detalle:
        d.cantidad_terneros != null
          ? `${d.cantidad_terneros} terneros${d.peso_promedio ? ` · ${Number(d.peso_promedio)} kg promedio` : ""}`
          : "Faltan datos",
      estado: d.estado === "confirmado" ? "registrado" : "estimado",
      pregunta: null,
      respuesta: null,
      origen: "destete",
      href: "/hacienda/produccion",
    });
  }

  const porFecha = new Map<string, { cabezas: number; tipo: string }>();
  for (const e of conteos.data ?? []) {
    const x = porFecha.get(e.fecha) ?? { cabezas: 0, tipo: e.tipo };
    x.cabezas += e.cabezas;
    porFecha.set(e.fecha, x);
  }
  for (const [fecha, x] of porFecha) {
    lista.push({
      id: `conteo-${fecha}`,
      fecha,
      tipo: "conteo",
      titulo: `Conteo de hacienda · ${x.cabezas.toLocaleString("es-AR")} cabezas`,
      detalle: x.tipo === "conteo" ? null : `Conteo de ${x.tipo}`,
      estado: "registrado",
      pregunta: null,
      respuesta: null,
      origen: "conteo",
      href: "/hacienda/stock",
    });
  }

  return lista.sort((a, b) => b.fecha.localeCompare(a.fecha));
}
