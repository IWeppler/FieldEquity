import { crearClienteServidor } from "@/lib/supabase/servidor";

/**
 * Liquidaciones de la consignataria y su cruce con la planilla.
 *
 * Todo lo de este archivo va en PESOS, como está en el papel. La venta del
 * sistema viaja en dólares, pero el comprobante se verifica contra el
 * comprobante: convertir acá haría que ningún número coincida con lo que el
 * Administrador tiene en la mano.
 */

/** Así se llama la sociedad en los papeles. Todo lo que no sea esto es de otro. */
export const TITULAR_PROPIO = "LA MEDIALUNA DE TOSTADO S.A.";

export type Concepto = {
  concepto: string;
  alicuota: number | null;
  importe: number;
  grupo: "gasto" | "no_gravado" | "retencion";
};

export type FilaPlanilla = {
  fecha?: string;
  categoria?: string;
  cabezas?: number;
  kilos?: number;
  bruto?: number;
  gastos?: number;
  iva?: number;
};

export type Planilla = { hoja: string; filas: FilaPlanilla[] } | null;

export type Vencimiento = {
  id: string;
  fecha: string;
  importe: number;
  cobradoEl: string | null;
  demorada: boolean;
  demoradaNota: string | null;
};

export type LineaVenta = {
  id: string;
  categoria: string;
  cabezas: number;
  kilos: number;
  bruto: number;
  gastos: number;
  iva: number;
  comprador: string;
  nota: string | null;
};

export type Liquidacion = {
  id: string;
  numero: string;
  consignataria: string | null;
  consignatariaCuit: string | null;
  titular: string;
  titularCuit: string | null;
  renspa: string | null;
  remate: string | null;
  fechaOperacion: string;
  fechaLiquidacion: string | null;
  cabezas: number | null;
  kilos: number | null;
  bruto: number;
  conceptos: Concepto[];
  iva: number;
  total: number;
  archivo: string | null;
  planilla: Planilla;
  pregunta: string | null;
  nota: string | null;
  vencimientos: Vencimiento[];
  /** Las filas de venta del sistema que salen de este papel. */
  lineas: LineaVenta[];
};

const n = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

const SELECT_LIQ =
  "id, numero, consignataria, consignataria_cuit, titular, titular_cuit, renspa, remate, fecha_operacion, fecha_liquidacion, cabezas, kilos, bruto, conceptos, iva, total, archivo, planilla, pregunta, nota, vencimientos(id, fecha, importe, cobrado_el, demorada, demorada_nota, deleted_at), ventas(id, cantidad, peso, total, comision, iva, comprador, nota, deleted_at, categorias_hacienda(nombre))";

type FilaLiqDB = {
  id: string;
  numero: string;
  consignataria: string | null;
  consignataria_cuit: string | null;
  titular: string;
  titular_cuit: string | null;
  renspa: string | null;
  remate: string | null;
  fecha_operacion: string;
  fecha_liquidacion: string | null;
  cabezas: number | null;
  kilos: number | string | null;
  bruto: number | string;
  conceptos: Concepto[] | null;
  iva: number | string | null;
  total: number | string | null;
  archivo: string | null;
  planilla: Planilla;
  pregunta: string | null;
  nota: string | null;
  vencimientos:
    | {
        id: string;
        fecha: string;
        importe: number | string;
        cobrado_el: string | null;
        demorada: boolean | null;
        demorada_nota: string | null;
        deleted_at: string | null;
      }[]
    | null;
  ventas:
    | {
        id: string;
        cantidad: number;
        peso: number | string | null;
        total: number | string;
        comision: number | string | null;
        iva: number | string | null;
        comprador: string | null;
        nota: string | null;
        deleted_at: string | null;
        categorias_hacienda: { nombre: string } | { nombre: string }[] | null;
      }[]
    | null;
};

function aLiquidacion(l: FilaLiqDB): Liquidacion {
  return {
    id: l.id,
    numero: l.numero,
    consignataria: l.consignataria,
    consignatariaCuit: l.consignataria_cuit,
    titular: l.titular,
    titularCuit: l.titular_cuit,
    renspa: l.renspa,
    remate: l.remate,
    fechaOperacion: l.fecha_operacion,
    fechaLiquidacion: l.fecha_liquidacion,
    cabezas: l.cabezas,
    kilos: l.kilos === null ? null : Number(l.kilos),
    bruto: n(l.bruto),
    conceptos: (l.conceptos ?? []).map((c) => ({
      ...c,
      importe: Number(c.importe),
    })),
    iva: n(l.iva),
    total: n(l.total),
    archivo: l.archivo,
    planilla: l.planilla,
    pregunta: l.pregunta,
    nota: l.nota,
    vencimientos: (l.vencimientos ?? [])
      .filter((v) => !v.deleted_at)
      .map((v) => ({
        id: v.id,
        fecha: v.fecha,
        importe: n(v.importe),
        cobradoEl: v.cobrado_el,
        demorada: Boolean(v.demorada),
        demoradaNota: v.demorada_nota,
      }))
      .sort((a, b) => a.fecha.localeCompare(b.fecha)),
    lineas: (l.ventas ?? [])
      .filter((v) => !v.deleted_at)
      .map((v) => {
        const cat = Array.isArray(v.categorias_hacienda)
          ? v.categorias_hacienda[0]
          : v.categorias_hacienda;
        return {
          id: v.id,
          categoria: cat?.nombre ?? "—",
          cabezas: v.cantidad,
          kilos: n(v.peso),
          bruto: n(v.total),
          gastos: n(v.comision),
          iva: n(v.iva),
          comprador: v.comprador ?? "—",
          nota: v.nota,
        };
      }),
  };
}

export async function traerLiquidaciones(): Promise<Liquidacion[]> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("liquidaciones")
    .select(SELECT_LIQ)
    .is("deleted_at", null)
    .order("fecha_operacion", { ascending: false });
  return ((data ?? []) as unknown as FilaLiqDB[]).map(aLiquidacion);
}

export async function traerLiquidacion(
  id: string,
): Promise<Liquidacion | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("liquidaciones")
    .select(SELECT_LIQ)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  return data ? aLiquidacion(data as unknown as FilaLiqDB) : null;
}

/** URL firmada de vida corta para ver el papel. Null si todavía no se subió. */
export async function urlDelComprobante(
  archivo: string | null,
): Promise<string | null> {
  if (!archivo) return null;
  const supabase = await crearClienteServidor();
  const { data } = await supabase.storage
    .from("comprobantes")
    .createSignedUrl(archivo, 60 * 10);
  return data?.signedUrl ?? null;
}

/* -------------------------------------------------------------- desglose */

/** Lo que descuenta la consignataria: comisión, compensación, recepción, derechos. */
export function gastosDe(l: Pick<Liquidacion, "conceptos">): number {
  return -l.conceptos
    .filter((c) => c.grupo !== "retencion")
    .reduce((a, c) => a + c.importe, 0);
}

export function retencionesDe(l: Pick<Liquidacion, "conceptos">): number {
  return -l.conceptos
    .filter((c) => c.grupo === "retencion")
    .reduce((a, c) => a + c.importe, 0);
}

export function esDeOtroTitular(l: Pick<Liquidacion, "titular">): boolean {
  return l.titular.trim().toUpperCase() !== TITULAR_PROPIO;
}

/* ------------------------------------------------------------ conciliación */

export type CampoCruce =
  | "fecha"
  | "cabezas"
  | "kilos"
  | "bruto"
  | "gastos"
  | "iva";

export type Cruce = {
  campo: CampoCruce;
  rotulo: string;
  planilla: number | string | null;
  comprobante: number | string | null;
  sistema: number | string | null;
  /** true si la planilla dice otra cosa que el papel. */
  difiere: boolean;
};

/** Tolerancia en pesos y kilos: la planilla redondea a entero. */
const TOL = 2;

function suma(filas: FilaPlanilla[], k: keyof FilaPlanilla): number | null {
  const valores = filas
    .map((f) => f[k])
    .filter((v): v is number => typeof v === "number");
  return valores.length ? valores.reduce((a, v) => a + v, 0) : null;
}

/**
 * Planilla, comprobante y sistema, campo por campo.
 *
 * El sistema se compara solo en lo que es de la sociedad: en una consignación
 * compartida el papel dice 39 y el sistema 28 a propósito, y eso no es un
 * error del sistema sino el dato que hay que confirmar.
 */
export function cruzar(l: Liquidacion): Cruce[] {
  const filas = l.planilla?.filas ?? [];
  const hayPlanilla = filas.length > 0;
  const sis = {
    cabezas: l.lineas.reduce((a, x) => a + x.cabezas, 0),
    kilos: l.lineas.reduce((a, x) => a + x.kilos, 0),
    bruto: l.lineas.reduce((a, x) => a + x.bruto, 0),
    gastos: l.lineas.reduce((a, x) => a + x.gastos, 0),
    iva: l.lineas.reduce((a, x) => a + x.iva, 0),
  };
  const fechasPlanilla = [
    ...new Set(filas.map((f) => f.fecha).filter(Boolean)),
  ] as string[];

  const num = (
    campo: CampoCruce,
    rotulo: string,
    planilla: number | null,
    comprobante: number | null,
    sistema: number,
  ): Cruce => ({
    campo,
    rotulo,
    planilla,
    comprobante,
    sistema: l.lineas.length ? sistema : null,
    difiere:
      hayPlanilla &&
      planilla !== null &&
      comprobante !== null &&
      Math.abs(planilla - comprobante) > TOL,
  });

  return [
    {
      campo: "fecha",
      rotulo: "Fecha",
      planilla: fechasPlanilla.join(" · ") || null,
      comprobante: l.fechaOperacion,
      sistema: l.lineas.length ? l.fechaOperacion : null,
      difiere:
        hayPlanilla && fechasPlanilla.some((f) => f !== l.fechaOperacion),
    },
    num("cabezas", "Cabezas", suma(filas, "cabezas"), l.cabezas, sis.cabezas),
    num("kilos", "Kilos", suma(filas, "kilos"), l.kilos, sis.kilos),
    num("bruto", "Bruto", suma(filas, "bruto"), l.bruto, sis.bruto),
    num("gastos", "Gastos", suma(filas, "gastos"), gastosDe(l), sis.gastos),
    num("iva", "IVA", suma(filas, "iva"), l.iva || null, sis.iva),
  ];
}

export type EstadoRevision =
  | "coincide"
  | "diferencias"
  | "no_esta_en_planilla"
  | "otro_titular"
  | "compartida";

export function estadoDe(l: Liquidacion): EstadoRevision {
  if (esDeOtroTitular(l)) return "otro_titular";
  const cabezasPropias = l.lineas.reduce((a, x) => a + x.cabezas, 0);
  if (l.cabezas !== null && cabezasPropias > 0 && cabezasPropias < l.cabezas)
    return "compartida";
  if (!l.planilla?.filas?.length) return "no_esta_en_planilla";
  return cruzar(l).some((c) => c.difiere) ? "diferencias" : "coincide";
}

export const ROTULO_ESTADO: Record<EstadoRevision, string> = {
  coincide: "Coincide",
  diferencias: "Con diferencias",
  no_esta_en_planilla: "No está en la planilla",
  otro_titular: "A nombre de otro",
  compartida: "Compartida",
};
