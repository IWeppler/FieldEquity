import { crearClienteServidor } from "@/lib/supabase/servidor";

/**
 * La cuenta particular de E.W con la sociedad, tal como la lleva la planilla.
 *
 * Va en pesos y en el orden de las FILAS de la planilla, no de las fechas: el
 * saldo que arrastra la planilla sigue ese orden, y es la única forma de ver
 * en qué renglón empieza una diferencia.
 *
 * E.W y J.W son dos personas distintas. La cuenta es de E.W, pero muchos
 * conceptos hablan de J.W (plata que la sociedad le pasa a J.W, facturas que
 * J.W paga por la sociedad). Se marca quién aparece en cada renglón para poder
 * seguir esos cruces.
 */

export type Persona = "EW" | "JW" | "NW" | "LML";

export type Rubro =
  | "cuota_gasto"
  | "sueldo"
  | "transferencia"
  | "departamento"
  | "hacienda"
  | "iva"
  | "otro";

export const ROTULO_RUBRO: Record<Rubro, string> = {
  cuota_gasto: "Parte del gasto mensual",
  sueldo: "Sueldo de Nicolás",
  transferencia: "Transferencias",
  departamento: "Departamento (Tagle, Portela, ABL)",
  hacienda: "Hacienda",
  iva: "IVA de facturas",
  otro: "Otros",
};

export type MovimientoCuenta = {
  id: string;
  fila: number;
  fecha: string;
  concepto: string;
  ingreso: number;
  egreso: number;
  saldoPlanilla: number | null;
  /** Saldo recalculado sumando fila por fila desde el principio. */
  saldoCalculado: number;
  nota: string | null;
  personas: Persona[];
  rubro: Rubro;
  /** La fecha no sigue a la de la fila anterior por más de 60 días. */
  fechaFueraDeOrden: boolean;
};

/**
 * Quién aparece en el concepto. Por texto, así que es una pista y no un dato:
 * "NW" es Nicolás (el encargado) y "LML" es la sociedad.
 */
function personasDe(concepto: string): Persona[] {
  const c = ` ${concepto.toUpperCase()} `;
  const p: Persona[] = [];
  if (/\bJW\b/.test(c)) p.push("JW");
  if (/\bEW\b/.test(c)) p.push("EW");
  if (/\bNW\b|NICOL/.test(c)) p.push("NW");
  if (/\bLML\b/.test(c)) p.push("LML");
  return p;
}

const MESES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

function rubroDe(concepto: string): Rubro {
  const c = concepto.toLowerCase();
  if (/tagle|portela|\babl\b|expensas|\bexp\b|arba/.test(c)) return "departamento";
  if (/sueldo|\bsac\b/.test(c)) return "sueldo";
  if (/\biva\b/.test(c) && !/pago iva/.test(c)) return "iva";
  if (esCuotaDeGasto(concepto)) return "cuota_gasto";
  if (/vaca|toro|novill|\bnov\b|cria|ternero|media vaca/.test(c)) return "hacienda";
  if (/transf|trans\.|tran\b|entrega|devoluc|devol|a cta|aporte/.test(c))
    return "transferencia";
  return "otro";
}

/**
 * "32 % LML dic.23", "29 % LML junio 25", "% marzo 26": la parte de E.W del
 * gasto mensual de la sociedad. Las facturas sueltas con un porcentaje
 * ("40% sem algodón", "29% gomas corolla") no son la cuota del mes.
 */
function esCuotaDeGasto(concepto: string): boolean {
  const c = concepto.toLowerCase();
  if (!c.includes("%")) return false;
  if (/fact|sem\b|semilla|gomas|accesorios|baston|bastón|saucuns|rado|toni|pelet|flete|coop|montado|bomba|margarita|tersamet|trt/.test(c))
    return false;
  const tieneMes = MESES.some((m) => c.includes(m)) || /\bmes\b/.test(c);
  return tieneMes && (/lml|gasto|mes/.test(c) || /^\s*%/.test(c));
}

export async function traerCuentaParticular(): Promise<MovimientoCuenta[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("cuenta_corriente_socio")
    .select("id, fila_planilla, fecha, sentido, monto, concepto, saldo_declarado, nota")
    .is("deleted_at", null)
    .order("fila_planilla", { ascending: true, nullsFirst: false });

  let saldo = 0;
  let fechaAnterior: string | null = null;

  return (data ?? []).map((m) => {
    const monto = Number(m.monto);
    const ingreso = m.sentido === "ingreso" ? monto : 0;
    const egreso = m.sentido === "egreso" ? monto : 0;
    saldo += ingreso - egreso;

    const fueraDeOrden =
      fechaAnterior !== null &&
      Math.abs(
        new Date(m.fecha).getTime() - new Date(fechaAnterior).getTime(),
      ) >
        60 * 86_400_000;
    fechaAnterior = m.fecha;

    const concepto = m.concepto ?? "";
    return {
      id: m.id,
      fila: m.fila_planilla ?? 0,
      fecha: m.fecha,
      concepto,
      ingreso,
      egreso,
      saldoPlanilla:
        m.saldo_declarado === null ? null : Number(m.saldo_declarado),
      saldoCalculado: saldo,
      nota: m.nota,
      personas: personasDe(concepto),
      rubro: rubroDe(concepto),
      fechaFueraDeOrden: fueraDeOrden,
    };
  });
}

/**
 * Renglones de la planilla que tienen texto pero importe vacío o cero. No
 * mueven el saldo, así que no están en la base; se muestran igual porque dos
 * de ellos anuncian plata que "faltó anotar".
 */
export const RENGLONES_SIN_IMPORTE = [
  {
    fila: 199,
    fecha: "2023-10-13",
    concepto: "expensas sept 23 = 290.000",
    lectura:
      "Anota un gasto de $290.000 con importe cero. Hay un egreso de $290.000 de expensas el 15/12/2023: puede ser ese mismo, cargado dos meses después.",
  },
  {
    fila: 209,
    fecha: "2023-11-17",
    concepto: "senasa 27 * 127",
    lectura: "SENASA de 27 animales a $127 ($3.429). Sin importe.",
  },
  {
    fila: 310,
    fecha: "2025-01-09",
    concepto: "(sin concepto)",
    lectura: "Renglón vacío con importe cero.",
  },
  {
    fila: 338,
    fecha: "2025-06-04",
    concepto: "29 % LML marzo 25 — 2.899.871 ya saldado en marzo pero faltó anotar",
    lectura:
      "La cuota de gasto de marzo 2025 ($2.899.871) dice que se pagó pero nunca se anotó. Si es así, el saldo real está $2.899.871 más abajo que el de la planilla.",
  },
] as const;

/* ----------------------------------------------- gasto real vs presupuesto */

export type CuotaMensual = {
  /** Mes del gasto al que corresponde la cuota: "2025-03". */
  mes: string;
  fecha: string;
  concepto: string;
  cuota: number;
  porcentaje: number;
  /** Porcentaje leído del concepto, o el último conocido si el concepto no lo dice. */
  porcentajeSupuesto: boolean;
  /** cuota / porcentaje: cuánto habría gastado la sociedad ese mes. */
  gastoImplicito: number;
};

function mesDelConcepto(concepto: string, fecha: string): string {
  const c = concepto.toLowerCase();
  const i = MESES.findIndex((m) => new RegExp(`\\b${m}`).test(c));
  const [anioF, mesF] = fecha.split("-").map(Number);
  if (i === -1) {
    // Sin mes escrito: la cuota se paga a mes vencido.
    const d = new Date(anioF, mesF - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }
  const anioEscrito = c.match(/(?:\b|\.)(\d{2}|\d{4})\s*$/)?.[1];
  let anio = anioEscrito
    ? Number(anioEscrito.length === 2 ? `20${anioEscrito}` : anioEscrito)
    : anioF;
  // "dic" pagado en enero sin año: es del año anterior.
  if (!anioEscrito && i + 1 > mesF) anio = anioF - 1;
  return `${anio}-${String(i + 1).padStart(2, "0")}`;
}

/**
 * Reconstruye el gasto mensual de la sociedad a partir de la parte que paga
 * E.W. Es una estimación: vale solo si el porcentaje del concepto es la parte
 * de E.W sobre TODO el gasto del mes.
 */
export function cuotasDeGasto(movs: MovimientoCuenta[]): CuotaMensual[] {
  let ultimo = 0.32;
  return movs
    .filter((m) => m.egreso > 0 && m.rubro === "cuota_gasto")
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map((m) => {
      const pct = m.concepto.match(/(\d{2})\s*%/)?.[1];
      const porcentaje = pct ? Number(pct) / 100 : ultimo;
      if (pct) ultimo = porcentaje;
      return {
        mes: mesDelConcepto(m.concepto, m.fecha),
        fecha: m.fecha,
        concepto: m.concepto,
        cuota: m.egreso,
        porcentaje,
        porcentajeSupuesto: !pct,
        gastoImplicito: m.egreso / porcentaje,
      };
    });
}

/**
 * Posibles ventas de hacienda que pasan por la cuenta particular y no por la
 * planilla de ventas. Por texto: una pista para preguntar, no un registro.
 */
export function ventasEnLaCuenta(movs: MovimientoCuenta[]) {
  return movs.filter((m) => m.rubro === "hacienda");
}
