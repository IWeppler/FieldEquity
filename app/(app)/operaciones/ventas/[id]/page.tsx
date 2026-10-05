import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { RiArrowLeftLine } from "@remixicon/react";

import { Panel } from "@/components/dashboard/panel";
import { BotonImprimir } from "@/components/operaciones/detalle-acciones";
import { pesos, Renglon } from "@/components/operaciones/detalle-liquidacion";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { formatDate, formatHead, formatKg } from "@/lib/format";

/**
 * Una venta sin papel.
 *
 * Si la venta tiene liquidación, su detalle es el de la liquidación —- que
 * puede traer varias categorías —- y esta ruta redirige ahí. Lo que queda acá
 * son las ventas que salen solo de la planilla: se muestran tal cual, con el
 * aviso de que no hay nada contra qué verificarlas.
 */

export const dynamic = "force-dynamic";

export default async function DetalleVenta(
  props: PageProps<"/operaciones/ventas/[id]">,
) {
  const { id } = await props.params;
  const supabase = await crearClienteServidor();

  const { data: venta } = await supabase
    .from("ventas")
    .select(
      "id, fecha, cantidad, peso, total, comision, iva, comprador, comprobante, nota, liquidacion_id, moneda_original, categorias_hacienda(nombre)",
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!venta) notFound();

  const categoria =
    (Array.isArray(venta.categorias_hacienda)
      ? venta.categorias_hacienda[0]
      : venta.categorias_hacienda
    )?.nombre ?? "Venta";

  if (venta.liquidacion_id)
    redirect(`/operaciones/liquidaciones/${venta.liquidacion_id}`);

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
          {categoria} · {formatDate(venta.fecha)}
        </h1>
        <p className="text-body-sm text-text-secondary">
          {`Sin comprobante${venta.comprobante ? ` (${venta.comprobante})` : ""} · ${venta.comprador ?? "comprador sin anotar"}`}
        </p>
      </header>

      <SinLiquidacion
        venta={{
          cabezas: venta.cantidad,
          kilos: Number(venta.peso ?? 0),
          bruto: Number(venta.total),
          gastos: Number(venta.comision ?? 0),
          iva: venta.iva === null ? null : Number(venta.iva),
          moneda: venta.moneda_original,
          nota: venta.nota,
        }}
      />
    </article>
  );
}

function SinLiquidacion({
  venta,
}: {
  venta: {
    cabezas: number;
    kilos: number;
    bruto: number;
    gastos: number;
    iva: number | null;
    moneda: string;
    nota: string | null;
  };
}) {
  const fmt = (v: number) =>
    venta.moneda === "ARS" ? pesos(v) : `USD ${v.toLocaleString("es-AR")}`;

  return (
    <>
      <div className="border-border bg-surface rounded-md border px-4 py-3">
        <p className="text-body-sm text-text-secondary">
          Esta venta sale solo de la planilla: no hay liquidación cargada, así
          que no se puede verificar ni saber cuándo se cobró. Si aparece el
          papel, se carga y queda atada acá.
        </p>
        {venta.nota && (
          <p className="text-body-sm text-text-primary mt-2">{venta.nota}</p>
        )}
      </div>
      <Panel label="Lo que dice la planilla" aside="en la moneda original">
        <dl className="text-body-sm flex flex-col px-4 py-3">
          <Renglon label="Cabezas" valor={formatHead(venta.cabezas)} />
          <Renglon
            label="Kilos"
            valor={venta.kilos ? formatKg(venta.kilos, { decimals: 0 }) : "—"}
          />
          <Renglon label="Bruto" valor={fmt(venta.bruto)} fuerte />
          <Renglon label="Gastos" valor={fmt(venta.gastos)} />
          <Renglon label="IVA" valor={venta.iva === null ? "—" : fmt(venta.iva)} />
        </dl>
      </Panel>
    </>
  );
}
