import Link from "next/link";
import { notFound } from "next/navigation";
import { RiArrowLeftLine } from "@remixicon/react";

import { BotonImprimir } from "@/components/operaciones/detalle-acciones";
import { DetalleLiquidacion } from "@/components/operaciones/detalle-liquidacion";
import {
  traerLiquidacion,
  urlDelComprobante,
} from "@/lib/datos/liquidaciones";
import { puedeEscribir, sesionActual } from "@/lib/supabase/servidor";
import { formatDate } from "@/lib/format";

/**
 * Una liquidación entera, con su papel al lado.
 *
 * Se puede imprimir: la hoja impresa es la que se lleva a la reunión con el
 * campo, con las preguntas pendientes arriba y el comprobante en la hoja
 * siguiente.
 */

export const dynamic = "force-dynamic";

export default async function PaginaLiquidacion(
  props: PageProps<"/operaciones/liquidaciones/[id]">,
) {
  const { id } = await props.params;
  const [liq, { rol }] = await Promise.all([
    traerLiquidacion(id),
    sesionActual(),
  ]);
  if (!liq) notFound();

  const url = await urlDelComprobante(liq.archivo);
  const titulo =
    liq.lineas.length === 1
      ? liq.lineas[0].categoria
      : liq.lineas.length > 1
        ? [...new Set(liq.lineas.map((l) => l.categoria))].join(", ")
        : "Liquidación";

  return (
    <article className="flex flex-col gap-5 print:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/operaciones/ventas"
          className="text-body-sm text-accent-text inline-flex items-center gap-1 print:hidden"
        >
          <RiArrowLeftLine size={15} aria-hidden />
          Volver a compras y ventas
        </Link>
        <BotonImprimir />
      </div>

      <header className="flex flex-col gap-1">
        <h1 className="text-h1 text-text-primary">
          {titulo} · {formatDate(liq.fechaOperacion)}
        </h1>
        <p className="text-body-sm text-text-secondary">
          {liq.remate ?? "Remate"} · comprobante {liq.numero}
          {liq.consignataria ? ` · ${liq.consignataria}` : ""}
        </p>
      </header>

      <DetalleLiquidacion liq={liq} url={url} editable={puedeEscribir(rol)} />
    </article>
  );
}
