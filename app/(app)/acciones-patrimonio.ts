"use server";

import { revalidatePath } from "next/cache";

import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";
import { tipoCambioVigente } from "@/lib/tipo-cambio";

export type Resultado = { ok: true } | { error: string };

/**
 * Carga el saldo de una cuenta (caja, banco) a una fecha.
 *
 * No pisa el anterior: es una foto nueva, como un conteo. La composición del
 * patrimonio toma la última de cada cuenta. En pesos se sella el dólar del
 * día, igual que cualquier importe del sistema.
 */
export async function guardarSaldo(s: {
  fecha: string;
  cuenta: string;
  monto: number;
  moneda: "ARS" | "USD";
  nota?: string;
}): Promise<Resultado> {
  const { rol } = await sesionActual();
  if (!puedeEscribir(rol)) return { error: "No tenés permiso para cargar saldos." };
  if (!s.fecha) return { error: "Falta la fecha del saldo." };
  if (!s.cuenta.trim()) return { error: "Falta la cuenta: “Caja”, “Banco Nación”…" };
  if (!Number.isFinite(s.monto)) return { error: "El monto tiene que ser un número." };

  const supabase = await crearClienteServidor();
  const cotizacion = s.moneda === "ARS" ? await tipoCambioVigente(supabase) : null;
  if (s.moneda === "ARS" && !cotizacion)
    return {
      error: "No hay cotización del dólar cargada: sin ella el saldo en pesos no se puede convertir.",
    };

  const { error } = await supabase.from("saldos_liquidez").insert({
    fecha: s.fecha,
    cuenta: s.cuenta.trim(),
    monto: s.monto,
    moneda_original: s.moneda,
    tipo_cambio_snapshot: cotizacion?.valor ?? null,
    nota: s.nota?.trim() || null,
  });
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}
