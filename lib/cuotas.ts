/**
 * El estado de una cuota, en un solo lugar.
 *
 * Cobranzas, el detalle de la venta, el calendario y las notificaciones leen
 * de acá. Si cada pantalla decidiera por su cuenta cuándo una cuota está
 * cobrada, tarde o temprano dos dirían cosas distintas de la misma plata.
 *
 * La regla: lo normal es que la consignataria pague. Pasada la fecha y un
 * margen para que se acredite, la cuota se da por cobrada sin que nadie tenga
 * que entrar a confirmarla. Lo que se carga es la excepción: "no entró" la
 * deja demorada, y cuando finalmente entra se marca cobrada.
 */

/** Días después del vencimiento para que la plata se acredite. */
export const MARGEN_DIAS = 7;

export type EstadoCuota =
  /** La fecha todavía no llegó. */
  | "por_vencer"
  /** Venció hace menos del margen: se espera que se acredite. */
  | "por_acreditar"
  /** Confirmada por alguien, o asumida pasado el margen. */
  | "cobrada"
  /** Alguien avisó que no entró. Es lo único que cuenta como deuda. */
  | "demorada";

export type CuotaBase = {
  fecha: string;
  cobradoEl: string | null;
  demorada: boolean;
};

export type EstadoDeCuota = {
  estado: EstadoCuota;
  /** Cobrada sin que nadie la confirme: se dio por cobrada pasado el margen. */
  asumida: boolean;
  /** Días desde el vencimiento (0 si no venció). */
  diasVencida: number;
  /** Cuándo se da por cobrada si nadie avisa. Solo en por_acreditar. */
  seAsumeEl: string | null;
};

const DIA = 86_400_000;

const isoMas = (iso: string, dias: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
};

export function estadoDeCuota(
  c: CuotaBase,
  hoy: string = new Date().toISOString().slice(0, 10),
): EstadoDeCuota {
  const diasVencida = Math.max(
    0,
    Math.floor(
      (new Date(`${hoy}T12:00:00`).getTime() -
        new Date(`${c.fecha}T12:00:00`).getTime()) /
        DIA,
    ),
  );

  if (c.cobradoEl)
    return { estado: "cobrada", asumida: false, diasVencida, seAsumeEl: null };
  if (c.demorada)
    return { estado: "demorada", asumida: false, diasVencida, seAsumeEl: null };
  if (c.fecha > hoy)
    return { estado: "por_vencer", asumida: false, diasVencida: 0, seAsumeEl: null };
  if (diasVencida <= MARGEN_DIAS)
    return {
      estado: "por_acreditar",
      asumida: false,
      diasVencida,
      seAsumeEl: isoMas(c.fecha, MARGEN_DIAS + 1),
    };
  return { estado: "cobrada", asumida: true, diasVencida, seAsumeEl: null };
}

export const ROTULO_CUOTA: Record<EstadoCuota, string> = {
  por_vencer: "Por vencer",
  por_acreditar: "Por acreditar",
  cobrada: "Cobrada",
  demorada: "Demorada",
};
