"use server";

import { revalidatePath } from "next/cache";

import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";
import { tipoCambioVigente } from "@/lib/tipo-cambio";

/**
 * Todo lo que se configura, guardado en la base.
 *
 * Los editores de Configuración guardaban en estado de sesión: se agregaba un
 * potrero, se recargaba, y no había pasado nada. Peor: la importación valida
 * contra los catálogos de la base, así que un potrero que solo existía en la
 * pantalla hacía fallar la carga con "no existe".
 *
 * Reglas que valen para todas las acciones de este archivo:
 *
 *   - Escribe solo quien carga datos. El Inversor lee.
 *   - Nada se borra de verdad: `deleted_at`. Un potrero borrado sigue siendo el
 *     destino de movimientos viejos, y perderlo rompería la historia.
 *   - Al terminar se revalida el layout entero: un catálogo se lee en media app.
 */

/** Lo que devuelve toda acción de esta pantalla. Serializable, sin clientes. */
export type Resultado = { ok: true } | { error: string };

const SIN_PERMISO = "No tenés permiso para cambiar la configuración.";

async function guardia() {
  const { rol } = await sesionActual();
  if (!puedeEscribir(rol)) return null;
  return crearClienteServidor();
}

const listo = (): Resultado => {
  revalidatePath("/", "layout");
  return { ok: true as const };
};

/* --------------------------------------------------------------- moneda -- */

/**
 * Con qué dólar valúa el sistema.
 *
 * Es una decisión del negocio y no una preferencia de pantalla: cambia TODA
 * cifra en dólares que no tenga snapshot propio. Lo ya cargado no se recalcula
 * —- cada operación guarda a qué dólar se convirtió el día que se cargó.
 */
export async function elegirFuenteDeConversion(fuente: string) {
  if (fuente !== "oficial" && fuente !== "blue") {
    return { error: "Casa desconocida." };
  }

  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { error } = await supabase
    .from("parametros_sistema")
    .upsert({ unico: true, fuente_conversion: fuente });

  if (error) return { error: error.message };
  return listo();
}

/**
 * De dónde sale el precio de la mercadería que indexa el alquiler.
 *
 * Rosario y Matba no dan el mismo número, y el canon de Don Pancho son kilos de
 * maíz: la fuente elegida cambia cuánta plata entra. Por eso es un parámetro
 * explícito y queda escrita en cada cobro.
 */
export async function guardarFuentePrecio(fuente: string) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { error } = await supabase
    .from("parametros_sistema")
    .upsert({ unico: true, fuente_precio_commodity: fuente });

  if (error) return { error: error.message };
  return listo();
}

/* ------------------------------------------------------------ catálogos -- */

export type CategoriaEntrada = {
  id?: string;
  nombre: string;
  pesoPromedioKg?: number | null;
  equivalenteVaca?: number | null;
};

/**
 * Las categorías de hacienda, con sus parámetros agronómicos.
 *
 * Van juntas porque son la misma fila: el peso promedio y el equivalente vaca
 * son columnas de la categoría, no una tabla aparte.
 */
export async function guardarCategorias(categorias: CategoriaEntrada[]) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { data: existentes } = await supabase
    .from("categorias_hacienda")
    .select("id, nombre")
    .is("deleted_at", null);

  const vivos = new Set(categorias.map((c) => c.id).filter(Boolean));

  for (const [orden, c] of categorias.entries()) {
    const nombre = c.nombre.trim();
    if (!nombre) continue;

    const fila = {
      nombre,
      orden,
      peso_promedio_kg: c.pesoPromedioKg ?? null,
      equivalente_vaca: c.equivalenteVaca ?? null,
    };

    const { error } = c.id
      ? await supabase.from("categorias_hacienda").update(fila).eq("id", c.id)
      : await supabase.from("categorias_hacienda").insert(fila);

    if (error) return { error: error.message };
  }

  // Lo que ya no está en la lista se da de baja, no se borra: hay movimientos
  // y ventas viejas apuntando a esa categoría.
  for (const e of existentes ?? []) {
    if (vivos.has(e.id)) continue;
    await supabase
      .from("categorias_hacienda")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", e.id);
  }

  return listo();
}

export type PotreroEntrada = {
  id?: string;
  nombre: string;
  hectareas: number | null;
};

export async function guardarPotreros(potreros: PotreroEntrada[]) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { data: existentes } = await supabase
    .from("potreros")
    .select("id")
    .is("deleted_at", null);

  const vivos = new Set(potreros.map((p) => p.id).filter(Boolean));

  for (const p of potreros) {
    const nombre = p.nombre.trim();
    if (!nombre) continue;

    const fila = { nombre, hectareas: p.hectareas };
    const { error } = p.id
      ? await supabase.from("potreros").update(fila).eq("id", p.id)
      : await supabase.from("potreros").insert(fila);

    if (error) return { error: error.message };
  }

  for (const e of existentes ?? []) {
    if (vivos.has(e.id)) continue;
    await supabase
      .from("potreros")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", e.id);
  }

  return listo();
}

export type CampoEntrada = {
  id?: string;
  nombre: string;
  ubicacion: string | null;
  hectareas: number | null;
  hectareasArrendadas: number;
  rentaPorHectarea: number | null;
  valorPorHectarea: number | null;
  tasadoAl: string | null;
};

/**
 * Los campos: la pantalla más sensible del sistema.
 *
 * De acá sale el capital en tierra, y contra ese capital se mide TODO retorno.
 * Equivocarse en un valor por hectárea mueve el retorno del ejercicio más que
 * un año entero de gestión.
 */
export async function guardarCampos(campos: CampoEntrada[]) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { data: existentes } = await supabase
    .from("establecimiento")
    .select("id")
    .is("deleted_at", null);

  const vivos = new Set(campos.map((c) => c.id).filter(Boolean));

  for (const c of campos) {
    const nombre = c.nombre.trim();
    if (!nombre) continue;

    const fila = {
      nombre,
      ubicacion: c.ubicacion,
      hectareas: c.hectareas,
      hectareas_arrendadas: c.hectareasArrendadas,
      renta_por_hectarea: c.rentaPorHectarea,
      valor_por_hectarea: c.valorPorHectarea,
      tasado_al: c.tasadoAl,
    };

    const esUuid = c.id && /^[0-9a-f-]{36}$/i.test(c.id);
    const { error } = esUuid
      ? await supabase.from("establecimiento").update(fila).eq("id", c.id!)
      : await supabase.from("establecimiento").insert(fila);

    if (error) return { error: error.message };
  }

  for (const e of existentes ?? []) {
    if (vivos.has(e.id)) continue;
    await supabase
      .from("establecimiento")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", e.id);
  }

  return listo();
}

export type PrecioEntrada = { categoria: string; usdPorKg: number };

/**
 * Precios de referencia por categoría.
 *
 * Se guarda una fila NUEVA con la fecha de hoy en vez de pisar la anterior: el
 * precio de referencia es una serie, y borrar el de marzo para escribir el de
 * agosto hace imposible explicar por qué el ganado valía otra cosa hace cinco
 * meses.
 */
export async function guardarPrecios(precios: PrecioEntrada[]) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { data: categorias } = await supabase
    .from("categorias_hacienda")
    .select("id, nombre")
    .is("deleted_at", null);

  const idDe = new Map((categorias ?? []).map((c) => [c.nombre, c.id]));
  const hoy = new Date().toISOString().slice(0, 10);

  for (const p of precios) {
    const categoriaId = idDe.get(p.categoria);
    if (!categoriaId || !Number.isFinite(p.usdPorKg)) continue;

    const { error } = await supabase.from("precios_referencia").insert({
      categoria_id: categoriaId,
      precio_por_kg: p.usdPorKg,
      fecha: hoy,
      fuente: "Carga manual",
    });

    if (error) return { error: error.message };
  }

  return listo();
}

export type RubroEntrada = {
  id?: string;
  nombre: string;
  /** "Fijo" | "Variable" — se guarda en minúscula. */
  tipo: string;
  naturaleza: string;
};

/**
 * Los rubros de gasto, con sus dos clasificaciones.
 *
 * `tipo` dice si el gasto corre aunque no se venda una cabeza; `naturaleza`
 * dice si es del negocio o un retiro del dueño. La segunda es la que decide si
 * la rentabilidad de la operación se lee bien, así que vive en el rubro: no
 * cambia de un gasto a otro.
 */
export async function guardarRubros(rubros: RubroEntrada[]) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { data: existentes } = await supabase
    .from("categorias_gasto")
    .select("id")
    .is("deleted_at", null);

  const vivos = new Set(rubros.map((r) => r.id).filter(Boolean));

  for (const r of rubros) {
    const nombre = r.nombre.trim();
    if (!nombre) continue;

    const fila = {
      nombre,
      tipo: r.tipo.toLowerCase(),
      naturaleza: r.naturaleza,
    };
    const { error } = r.id
      ? await supabase.from("categorias_gasto").update(fila).eq("id", r.id)
      : await supabase.from("categorias_gasto").insert(fila);

    if (error) return { error: error.message };
  }

  for (const e of existentes ?? []) {
    if (vivos.has(e.id)) continue;
    await supabase
      .from("categorias_gasto")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", e.id);
  }

  return listo();
}

export type CompradorEntrada = {
  id?: string;
  nombre: string;
  tipo: string;
};

/**
 * Los compradores.
 *
 * Como texto libre en cada venta, "Frigorifico Rioplatense" y "Frig.
 * Rioplatense" son dos clientes distintos: la concentración de comprador —- que
 * es riesgo de crédito, no un dato de color —- sale mal.
 */
export async function guardarCompradores(compradores: CompradorEntrada[]) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { data: existentes } = await supabase
    .from("compradores")
    .select("id")
    .is("deleted_at", null);

  const vivos = new Set(compradores.map((c) => c.id).filter(Boolean));

  for (const c of compradores) {
    const nombre = c.nombre.trim();
    if (!nombre) continue;

    const fila = { nombre, tipo: c.tipo };
    const { error } = c.id
      ? await supabase.from("compradores").update(fila).eq("id", c.id)
      : await supabase.from("compradores").insert(fila);

    if (error) return { error: error.message };
  }

  for (const e of existentes ?? []) {
    if (vivos.has(e.id)) continue;
    await supabase
      .from("compradores")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", e.id);
  }

  return listo();
}

/**
 * El capital con el que abre un ejercicio.
 *
 * Es la pieza que faltaba para que el retorno de un ejercicio viejo signifique
 * algo: sin la tasación de apertura no se puede separar cuánto rindió la
 * gestión de cuánto se apreció la tierra, y sin la valuación del ganado al abrir
 * no hay variación de hacienda, que es la mitad del resultado de un campo de
 * cría.
 */
export async function guardarApertura(
  etiqueta: string,
  valorCampoInicial: number | null,
  haciendaInicial: number | null,
) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { error } = await supabase
    .from("ejercicios")
    .update({
      valor_campo_inicial: valorCampoInicial,
      hacienda_inicial: haciendaInicial,
    })
    .eq("etiqueta", etiqueta);

  if (error) return { error: error.message };
  return listo();
}

/** Cuántos equivalentes vaca por hectárea aguanta el campo. */
export async function guardarReceptividad(valor: number | null) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { error } = await supabase
    .from("parametros_sistema")
    .upsert({ unico: true, receptividad_ev_ha: valor });

  if (error) return { error: error.message };
  return listo();
}

export type UsoEntrada = {
  id?: string;
  establecimientoId: string;
  desde: string;
  hasta: string | null;
  uso: string;
  superficieHa: number;
  canonUsdHa: number | null;
};

/**
 * El historial de uso de los campos.
 *
 * De acá sale el denominador de todo indicador agronómico. Estaba mal: el
 * sistema dividía kilos y equivalentes vaca por la superficie total con un
 * campo alquilado adentro, así que la carga salía casi a la mitad de la real.
 *
 * Un tramo abierto es el uso de hoy; los cerrados son historia y por eso se dan
 * de baja en vez de borrarse: un ejercicio viejo tiene que poder recalcularse
 * con el uso que el campo tenía entonces, no con el de ahora.
 */
export async function guardarUsos(usos: UsoEntrada[]) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const USOS_VALIDOS = ["ganadero", "arrendado", "arrendado_sin_canon"];

  for (const u of usos) {
    if (!USOS_VALIDOS.includes(u.uso)) {
      return { error: `Uso desconocido: ${u.uso}` };
    }
    if (!u.establecimientoId || !u.desde || !(u.superficieHa > 0)) {
      return {
        error: "Cada tramo necesita campo, fecha de inicio y hectáreas.",
      };
    }
    if (u.hasta && u.hasta <= u.desde) {
      return { error: "El fin de un tramo tiene que ser posterior al inicio." };
    }
  }

  const { data: existentes } = await supabase
    .from("establecimiento_uso")
    .select("id")
    .is("deleted_at", null);

  const vivos = new Set(usos.map((u) => u.id).filter(Boolean));

  for (const u of usos) {
    const fila = {
      establecimiento_id: u.establecimientoId,
      desde: u.desde,
      hasta: u.hasta,
      uso: u.uso,
      superficie_ha: u.superficieHa,
      canon_usd_ha: u.uso === "arrendado" ? u.canonUsdHa : null,
    };

    const { error } = u.id
      ? await supabase.from("establecimiento_uso").update(fila).eq("id", u.id)
      : await supabase.from("establecimiento_uso").insert(fila);

    if (error) return { error: error.message };
  }

  for (const e of existentes ?? []) {
    if (vivos.has(e.id)) continue;
    await supabase
      .from("establecimiento_uso")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", e.id);
  }

  return listo();
}

/** La receptividad de UN campo: cuántos EV/ha sostiene. */
export async function guardarReceptividadDeCampo(
  establecimientoId: string,
  valor: number | null,
) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { error } = await supabase
    .from("establecimiento")
    .update({ receptividad_ev_ha: valor })
    .eq("id", establecimientoId);

  if (error) return { error: error.message };
  return listo();
}

export type ContratoEntrada = {
  id?: string;
  establecimientoId: string;
  kgPorHa: number;
  cultivo: string;
  hectareas: number;
  vigenciaDesde: string;
  vigenciaHasta: string | null;
  mesesDeCobro: number[];
  fuentePrecio: string;
};

/**
 * El contrato de alquiler: kilos de mercadería por hectárea.
 *
 * No se guarda un importe porque no lo hay: el canon vale lo que valga el maíz
 * el día de cada cobro. Guardar un número fijo acá sería inventar un contrato
 * distinto del que se firmó.
 */
export async function guardarContrato(c: ContratoEntrada) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  if (!c.establecimientoId || !c.vigenciaDesde) {
    return { error: "El contrato necesita campo y fecha de inicio." };
  }
  if (!(c.kgPorHa > 0) || !(c.hectareas > 0)) {
    return { error: "Faltan los kilos por hectárea o la superficie." };
  }

  const fila = {
    establecimiento_id: c.establecimientoId,
    kg_por_ha: c.kgPorHa,
    cultivo: c.cultivo,
    hectareas: c.hectareas,
    vigencia_desde: c.vigenciaDesde,
    vigencia_hasta: c.vigenciaHasta,
    meses_de_cobro: c.mesesDeCobro.length > 0 ? c.mesesDeCobro : [4, 10],
    fuente_precio: c.fuentePrecio,
  };

  const { error } = c.id
    ? await supabase.from("contrato_arrendamiento").update(fila).eq("id", c.id)
    : await supabase.from("contrato_arrendamiento").insert(fila);

  if (error) return { error: error.message };
  return listo();
}

export type CobroEntrada = {
  contratoId: string;
  fecha: string;
  kgTotales: number;
  precioCommodity: number;
  unidadPrecio: string;
  fuentePrecio: string;
  monto: number;
  moneda: "ARS" | "USD";
  cultivo: string;
};

/**
 * Un cobro del alquiler, con todo lo que hizo falta para valuarlo.
 *
 * Se congelan dos cosas: el precio de la mercadería con su fuente, y el tipo de
 * cambio si el cobro vino en pesos. Los dos cobros de un año pueden caer a
 * precios de maíz muy distintos —- ese es el riesgo del contrato —- y con el
 * snapshot esa diferencia queda registrada en vez de promediarse.
 *
 * El precio también se guarda en la serie de la mercadería: sirve para leer el
 * contrato contra el mercado, aunque el cobro ya no dependa de eso.
 */
export async function guardarCobro(c: CobroEntrada) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };
  if (!(c.monto > 0))
    return { error: "El importe del cobro tiene que ser mayor a cero." };

  const cotizacion =
    c.moneda === "ARS" ? await tipoCambioVigente(supabase) : null;

  if (c.moneda === "ARS" && !cotizacion) {
    return {
      error:
        "El cobro viene en pesos y no hay cotización cargada. Sin tipo de cambio del día, este cobro no se puede llevar a dólares nunca más.",
    };
  }

  const { error } = await supabase.from("cobro_arrendamiento").insert({
    contrato_id: c.contratoId,
    fecha: c.fecha,
    kg_totales: c.kgTotales,
    precio_commodity: c.precioCommodity,
    unidad_precio: c.unidadPrecio,
    fuente_precio: c.fuentePrecio,
    monto_ars: c.moneda === "ARS" ? c.monto : null,
    monto_usd: c.moneda === "USD" ? c.monto : null,
    tipo_cambio_snapshot: cotizacion?.valor ?? null,
    fuente_conversion: cotizacion?.fuente ?? null,
  });

  if (error) return { error: error.message };

  // La serie de precios: el mismo dato, para poder mirar el contrato contra el
  // mercado más adelante.
  await supabase.from("precio_commodity").upsert(
    {
      cultivo: c.cultivo,
      fecha: c.fecha,
      precio: c.precioCommodity,
      unidad: c.unidadPrecio,
      moneda: c.moneda,
      fuente: c.fuentePrecio,
    },
    { onConflict: "cultivo,fecha,fuente" },
  );

  return listo();
}

export type TasacionEntrada = {
  id?: string;
  establecimientoId: string;
  fecha: string;
  valorPorHectarea: number;
  fuente: string | null;
};

/**
 * Las tasaciones de la tierra, por campo y con fecha.
 *
 * Es historial y no un atributo del campo: el capital de apertura de un
 * ejercicio sale de la tasación vigente ESE día. Con un solo valor por campo,
 * la apreciación de un ejercicio viejo se calculaba con el precio de hoy —- que
 * es exactamente la diferencia entre medir gestión y medir el mercado
 * inmobiliario.
 */
export async function guardarTasaciones(tasaciones: TasacionEntrada[]) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  const { data: existentes } = await supabase
    .from("tasacion")
    .select("id")
    .is("deleted_at", null);

  const vivas = new Set(tasaciones.map((t) => t.id).filter(Boolean));

  for (const t of tasaciones) {
    if (!t.establecimientoId || !t.fecha || !(t.valorPorHectarea >= 0)) {
      return { error: "Cada tasación necesita campo, fecha y valor." };
    }

    const fila = {
      establecimiento_id: t.establecimientoId,
      fecha: t.fecha,
      valor_por_hectarea: t.valorPorHectarea,
      fuente: t.fuente,
    };

    const { error } = t.id
      ? await supabase.from("tasacion").update(fila).eq("id", t.id)
      : await supabase.from("tasacion").insert(fila);

    if (error) return { error: error.message };
  }

  for (const e of existentes ?? []) {
    if (vivas.has(e.id)) continue;
    await supabase
      .from("tasacion")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", e.id);
  }

  return listo();
}

export type EjercicioEntrada = {
  etiqueta: string;
  desde: string;
  hasta: string;
  cerradoAl: string | null;
};

/**
 * Las fechas de cada ejercicio.
 *
 * Julio a junio es lo habitual, pero estaba escrito en el código: un
 * establecimiento que cierra en otro mes tenía todas las fechas mal y no había
 * forma de corregirlo sin tocar el fuente.
 */
export async function guardarEjercicios(ejercicios: EjercicioEntrada[]) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };

  for (const e of ejercicios) {
    if (!e.etiqueta || !e.desde || !e.hasta) {
      return { error: "Cada ejercicio necesita etiqueta y fechas." };
    }
    if (e.hasta <= e.desde) {
      return { error: `El ejercicio ${e.etiqueta} termina antes de empezar.` };
    }

    const fila = {
      etiqueta: e.etiqueta,
      desde: e.desde,
      hasta: e.hasta,
      cerrado_al: e.cerradoAl,
    };

    const { data: existente } = await supabase
      .from("ejercicios")
      .select("id")
      .eq("etiqueta", e.etiqueta)
      .is("deleted_at", null)
      .maybeSingle();

    const { error } = existente
      ? await supabase.from("ejercicios").update(fila).eq("id", existente.id)
      : await supabase.from("ejercicios").insert(fila);

    if (error) return { error: error.message };
  }

  return listo();
}

/** Con qué mes abre el ejercicio ganadero. */
export async function guardarMesDeInicio(mes: number) {
  const supabase = await guardia();
  if (!supabase) return { error: SIN_PERMISO };
  if (!(mes >= 1 && mes <= 12)) return { error: "El mes va de 1 a 12." };

  const { error } = await supabase
    .from("parametros_sistema")
    .upsert({ unico: true, mes_inicio_ejercicio: mes });

  if (error) return { error: error.message };
  return listo();
}
