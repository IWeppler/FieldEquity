import { NextResponse } from "next/server";

import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";
import { sincronizarTipoCambio, tipoCambioVigente } from "@/lib/tipo-cambio";

/**
 * Sincronización del tipo de cambio contra dolarapi.com.
 *
 * Es un Route Handler y no una Server Action porque también lo va a llamar un
 * cron —- una vez por día hábil alcanza: la cotización se mueve todo el tiempo,
 * pero un balance ganadero no se lee al segundo.
 *
 * `GET` devuelve la vigente sin tocar nada; `POST` sale a buscar y guarda.
 */

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await crearClienteServidor();
  const vigente = await tipoCambioVigente(supabase);

  if (!vigente) {
    return NextResponse.json(
      { error: "Todavía no hay ninguna cotización guardada." },
      { status: 404 },
    );
  }

  return NextResponse.json(vigente);
}

export async function POST(request: Request) {
  // Dos maneras de entrar: una persona con permiso de escritura, o el cron con
  // el secreto. Sin ninguna de las dos, cualquiera podría hacernos pegarle a
  // la API externa a discreción.
  const secreto = process.env.CRON_SECRET;
  const autorizacion = request.headers.get("authorization");
  const esCron = Boolean(secreto) && autorizacion === `Bearer ${secreto}`;

  if (!esCron) {
    const { user, rol } = await sesionActual();
    if (!user || !puedeEscribir(rol)) {
      return NextResponse.json(
        { error: "Sin permiso para actualizar la cotización." },
        { status: 403 },
      );
    }
  }

  const supabase = await crearClienteServidor();

  try {
    const { guardadas, cotizaciones } = await sincronizarTipoCambio(supabase);
    const vigente = await tipoCambioVigente(supabase);
    return NextResponse.json({ guardadas, cotizaciones, vigente });
  } catch (error) {
    // El detalle importa: "no anduvo" manda a revisar el código cuando el
    // problema puede ser que dolarapi esté caído.
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Falló la sincronización.",
      },
      { status: 502 },
    );
  }
}
