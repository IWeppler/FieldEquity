import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Cotizaciones del dólar, traídas de dolarapi.com.
 *
 * Se guardan dos casas: oficial y blue. La API publica siete, pero las otras
 * cinco son ruido en una pantalla donde cada número tiene que significar algo,
 * y un dato que nadie mira igual hay que explicarlo cuando alguien pregunta.
 *
 * Convertir, en cambio, se hace con UNA sola y está decidido acá abajo.
 */

/**
 * La que rige si el establecimiento todavía no eligió.
 *
 * Oficial: es a la que se factura y se liquida una venta de hacienda en blanco.
 * El blue queda a la vista al lado porque es la referencia con la que se piensa
 * el patrimonio, pero convertir un resultado con él mostraría plata que la
 * operación nunca movió.
 *
 * Es solo el default: el criterio real vive en
 * `establecimiento.fuente_conversion`, se elige desde Configuración y queda
 * escrito al lado de cada cifra convertida. Un patrimonio de esta magnitud
 * valuado a una punta o a la otra difiere muchísimo, así que el criterio no
 * puede ser una constante escondida en el código.
 */
export const FUENTE_POR_DEFECTO = "oficial";

/** Con qué dólar valúa este establecimiento. */
export async function fuenteDeConversion(
  supabase: SupabaseClient,
): Promise<string> {
  const { data } = await supabase
    .from("establecimiento")
    .select("fuente_conversion")
    .is("deleted_at", null)
    .limit(1)
    .maybeSingle();

  return data?.fuente_conversion ?? FUENTE_POR_DEFECTO;
}

/** Las dos que se guardan. La API publica más; no nos sirven. */
const CASAS_VALIDAS = ["oficial", "blue"] as const;

export type Cotizacion = {
  fuente: string;
  nombre: string;
  compra: number | null;
  /** Punta vendedora: lo que cuesta comprar un dólar. Es la que convierte. */
  venta: number;
  /** Cuándo se movió según la fuente. */
  actualizadoAt: string;
  /** Fecha de la cotización, en ISO corto. */
  fecha: string;
};

type RespuestaDolarApi = {
  moneda: string;
  casa: string;
  nombre: string;
  compra: number | null;
  venta: number | null;
  fechaActualizacion: string;
};

/**
 * Trae las cotizaciones de hoy.
 *
 * Sin caché: una cotización guardada por Next durante una hora es exactamente
 * el problema que este módulo viene a resolver.
 */
export async function traerCotizaciones(): Promise<Cotizacion[]> {
  const respuesta = await fetch("https://dolarapi.com/v1/dolares", {
    cache: "no-store",
    headers: { accept: "application/json" },
  });

  if (!respuesta.ok) {
    throw new Error(`dolarapi.com respondió ${respuesta.status}`);
  }

  const crudas = (await respuesta.json()) as RespuestaDolarApi[];

  return crudas
    .filter(
      (c): c is RespuestaDolarApi & { venta: number } =>
        c.moneda === "USD" &&
        typeof c.venta === "number" &&
        c.venta > 0 &&
        (CASAS_VALIDAS as readonly string[]).includes(c.casa),
    )
    .map((c) => ({
      fuente: c.casa,
      nombre: c.nombre,
      compra: c.compra,
      venta: c.venta,
      actualizadoAt: c.fechaActualizacion,
      // La fecha de la cotización sale de cuándo se movió, no de la hora del
      // servidor: un sync a la medianoche no puede guardar la del viernes con
      // fecha de sábado.
      fecha: c.fechaActualizacion.slice(0, 10),
    }));
}

/**
 * Guarda las cotizaciones. Si ya existe la de esa fecha y fuente, la pisa: el
 * dólar de las 11 y el de las 17 del mismo día son el mismo dato, más fresco.
 */
export async function sincronizarTipoCambio(
  supabase: SupabaseClient,
): Promise<{ guardadas: number; cotizaciones: Cotizacion[] }> {
  const cotizaciones = await traerCotizaciones();

  const { error } = await supabase.from("tipo_cambio").upsert(
    cotizaciones.map((c) => ({
      fecha: c.fecha,
      fuente: c.fuente,
      valor_ars_usd: c.venta,
      compra: c.compra,
      actualizado_at: c.actualizadoAt,
      updated_at: new Date().toISOString(),
    })),
    { onConflict: "fecha,fuente" },
  );

  if (error) throw new Error(error.message);

  return { guardadas: cotizaciones.length, cotizaciones };
}

export type TipoCambioVigente = {
  valor: number;
  fecha: string;
  fuente: string;
  /** Días desde la cotización. Más de 3 en un día hábil es dato viejo. */
  antiguedadEnDias: number;
};

/**
 * La cotización con la que convierte el sistema: la última guardada de la
 * fuente que rige. Null si nunca se sincronizó —- mejor no mostrar nada que
 * mostrar un número inventado.
 */
export async function tipoCambioVigente(
  supabase: SupabaseClient,
  fuente?: string,
): Promise<TipoCambioVigente | null> {
  const casa = fuente ?? (await fuenteDeConversion(supabase));

  const { data } = await supabase
    .from("tipo_cambio")
    .select("valor_ars_usd, fecha, fuente")
    .eq("fuente", casa)
    .is("deleted_at", null)
    .order("fecha", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) return null;

  const dias = Math.floor(
    (Date.now() - new Date(`${data.fecha}T12:00:00`).getTime()) / 86_400_000,
  );

  return {
    valor: Number(data.valor_ars_usd),
    fecha: data.fecha,
    fuente: data.fuente,
    antiguedadEnDias: Math.max(0, dias),
  };
}
