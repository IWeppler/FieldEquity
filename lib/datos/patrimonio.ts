import { crearClienteServidor } from "@/lib/supabase/servidor";
import { traerCobros } from "@/lib/datos/alquiler";
import { traerGastos, traerVentas } from "@/lib/datos/operaciones";

/**
 * Patrimonio: cuánto vale todo, y cómo cambió.
 *
 * La evolución sale de los cierres de ejercicio —- tierra tasada y hacienda
 * valuada en cada 30 de junio—, más un punto "hoy" con los números vivos. Es
 * todo en dólares porque atraviesa años: en pesos subiría por la devaluación.
 *
 * Cada punto trae además lo que el campo GENERÓ en ese período: ventas menos
 * gastos más alquiler cobrado. No es patrimonio —- esa plata se retiró o quedó
 * en caja—, pero sumado da cuánto creció la riqueza total, contando lo que ya
 * salió para la familia.
 */

export type PuntoPatrimonio = {
  fecha: string;
  /** "2023/24" o "Hoy". */
  etiqueta: string;
  campos: number;
  hacienda: number;
  /** Ventas − gastos del negocio + alquiler cobrado del período que cierra acá. */
  generado: number;
};

export async function traerEvolucionPatrimonial(hoy: {
  campos: number;
  hacienda: number | null;
}): Promise<PuntoPatrimonio[]> {
  const supabase = await crearClienteServidor();
  const [{ data }, cobros] = await Promise.all([
    supabase
      .from("ejercicios")
      .select(
        "etiqueta, desde, hasta, cerrado_al, valor_campo_final, hacienda_final, ventas, gasto_operativo",
      )
      .is("deleted_at", null)
      .not("cerrado_al", "is", null)
      .order("hasta", { ascending: true }),
    traerCobros(),
  ]);

  const alquilerEntre = (desde: string, hasta: string) =>
    cobros
      .filter((c) => c.fecha >= desde && c.fecha <= hasta)
      .reduce((a, c) => a + (c.montoUsd ?? 0), 0);

  const puntos: PuntoPatrimonio[] = (data ?? [])
    .filter((e) => e.valor_campo_final !== null && e.hacienda_final !== null)
    .map((e) => ({
      fecha: e.cerrado_al ?? e.hasta,
      etiqueta: e.etiqueta,
      campos: Number(e.valor_campo_final),
      hacienda: Number(e.hacienda_final),
      generado:
        Number(e.ventas ?? 0) -
        Number(e.gasto_operativo ?? 0) +
        alquilerEntre(e.desde, e.hasta),
    }));

  const fechaHoy = new Date().toISOString().slice(0, 10);
  const ultimo = puntos.at(-1);
  if (hoy.hacienda !== null && ultimo?.fecha !== fechaHoy) {
    // Lo generado desde el último cierre hasta hoy, con las mismas reglas.
    const desde = ultimo
      ? new Date(new Date(`${ultimo.fecha}T12:00:00`).getTime() + 86_400_000)
          .toISOString()
          .slice(0, 10)
      : "2000-01-01";
    const rango = { desde, hasta: fechaHoy };
    const [ventas, gastos] = await Promise.all([traerVentas(rango), traerGastos(rango)]);
    puntos.push({
      fecha: fechaHoy,
      etiqueta: "Hoy",
      campos: hoy.campos,
      hacienda: hoy.hacienda,
      generado:
        ventas.reduce((a, v) => a + v.total, 0) -
        gastos
          .filter((g) => g.naturaleza === "operativo")
          .reduce((a, g) => a + g.monto, 0) +
        alquilerEntre(desde, fechaHoy),
    });
  }
  return puntos;
}

export type SaldoLiquidez = {
  cuenta: string;
  fecha: string;
  /** En USD, con el cambio del día en que se cargó. */
  usd: number;
};

/** El último saldo de cada cuenta. Vacío si nunca se cargó ninguno. */
export async function traerLiquidez(): Promise<SaldoLiquidez[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("saldos_liquidez")
    .select("cuenta, fecha, monto, moneda_original, tipo_cambio_snapshot, created_at")
    .is("deleted_at", null)
    .order("fecha", { ascending: false })
    .order("created_at", { ascending: false });

  const vistas = new Set<string>();
  const saldos: SaldoLiquidez[] = [];
  for (const s of data ?? []) {
    const clave = s.cuenta.trim().toLowerCase();
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    const monto = Number(s.monto);
    const tc = s.tipo_cambio_snapshot === null ? null : Number(s.tipo_cambio_snapshot);
    saldos.push({
      cuenta: s.cuenta,
      fecha: s.fecha,
      usd: s.moneda_original === "ARS" && tc ? monto / tc : monto,
    });
  }
  return saldos;
}

/* ------------------------------------------------------ ingresos por año */

export type IngresoEjercicio = {
  etiqueta: string;
  hasta: string;
  ventas: number;
  alquiler: number;
  /** Hectáreas que sostuvieron hacienda, ponderadas por días. */
  haGanaderas: number;
  /** Hectáreas alquiladas (con o sin canon), ponderadas por días. */
  haAlquiladas: number;
  haTotales: number;
};

/**
 * Lo que entró por ejercicio, separado en ventas de hacienda y alquiler, con
 * las hectáreas de cada negocio para poder comparar por hectárea: la venta se
 * divide por la tierra ganadera y el alquiler por la alquilada.
 */
export async function traerIngresosPorEjercicio(
  ejercicios: { etiqueta: string; desde: string; hasta: string }[],
  superficie: (desde: string, hasta: string) => { ganadera: number; total: number },
): Promise<IngresoEjercicio[]> {
  const [ventas, cobros] = await Promise.all([traerVentas(null), traerCobros()]);
  const hoy = new Date().toISOString().slice(0, 10);

  return ejercicios
    .filter((e) => e.desde <= hoy)
    .map((e) => {
      const hasta = e.hasta < hoy ? e.hasta : hoy;
      const s = superficie(e.desde, hasta);
      return {
        etiqueta: e.etiqueta,
        hasta,
        ventas: ventas
          .filter((v) => v.fecha >= e.desde && v.fecha <= e.hasta)
          .reduce((a, v) => a + v.total, 0),
        alquiler: cobros
          .filter((c) => c.fecha >= e.desde && c.fecha <= e.hasta)
          .reduce((a, c) => a + (c.montoUsd ?? 0), 0),
        haGanaderas: s.ganadera,
        haAlquiladas: Math.max(s.total - s.ganadera, 0),
        haTotales: s.total,
      };
    })
    .filter((f) => f.ventas > 0 || f.alquiler > 0)
    .sort((a, b) => a.hasta.localeCompare(b.hasta));
}
