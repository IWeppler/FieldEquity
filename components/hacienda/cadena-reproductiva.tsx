import { RiAlertLine } from "@remixicon/react";

import { Panel, PiePanel } from "@/components/dashboard/panel";
import { FilaProporcion } from "@/components/dashboard/fila-proporcion";
import type { CadenaReproductiva as Cadena } from "@/lib/agronomia";
import { formatHead, formatKg, formatPercent } from "@/lib/format";

/**
 * Preñez → parición → destete, sobre la misma base.
 *
 * Los tres porcentajes se miden contra las vacas ENTORADAS, no cada uno contra
 * el eslabón anterior: así el largo de las barras muestra la caída, que es
 * justo lo que se pierde cuando cada número vive en su propia planilla.
 *
 * El cierre es kilos de ternero destetado por vaca entorada. Ese es el
 * resultado real de un ganado de cría —- preñez y destete son camino.
 */
export function CadenaReproductiva({
  cadena,
  dinero,
}: {
  cadena: Cadena;
  /** Formateador de plata: la fuga se lee en la moneda que esté elegida. */
  dinero: (usd: number) => string;
}) {
  const { entoradas } = cadena;

  return (
    <Panel
      label="Cadena reproductiva"
      aside={`${formatHead(entoradas)} vacas entoradas`}
      bodyClassName="flex flex-col"
    >
      <div className="flex flex-1 flex-col gap-1 px-4 pt-4 pb-2">
        <FilaProporcion
          label="Preñez"
          labelWidth="w-24"
          proporcion={cadena.prenez}
          value={formatHead(cadena.prenadas)}
          trailing={formatPercent(cadena.prenez, 1)}
        />
        <FilaProporcion
          label="Parición"
          labelWidth="w-24"
          proporcion={cadena.paricion}
          value={formatHead(cadena.nacidos)}
          trailing={formatPercent(cadena.paricion, 1)}
        />
        <FilaProporcion
          label="Destete"
          labelWidth="w-24"
          proporcion={cadena.destete}
          value={formatHead(cadena.destetados)}
          trailing={formatPercent(cadena.destete, 1)}
        />
      </div>

      {/* La fuga es lo que ningún Excel muestra: preñez y destete viven en
          planillas distintas y nadie resta una de la otra. Va en cabezas y en
          plata porque en puntos no duele. */}
      <div className="bg-debt border-border border-t px-4 py-3">
        <div className="flex items-start gap-2.5">
          <RiAlertLine
            size={18}
            aria-hidden
            className="text-debt-foreground mt-0.5 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-label text-debt-foreground uppercase">
              Se perdieron entre el tacto y el destete
            </p>
            <p className="text-debt-foreground text-body-sm mt-1">
              <span data-numeric className="font-semibold">
                {formatHead(cadena.fugaEnCabezas)} terneros
              </span>{" "}
              ·{" "}
              {(cadena.fugaEnPuntos * 100).toLocaleString("es-AR", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}{" "}
              puntos ·{" "}
              <span data-numeric className="font-semibold">
                {dinero(cadena.fugaEnDolares)}
              </span>
            </p>
            <p className="text-caption text-debt-foreground/80 mt-1">
              {formatHead(cadena.perdidaGestacion)} antes de nacer ·{" "}
              {formatHead(cadena.perdidaCrianza)} de la parición al destete
            </p>
          </div>
        </div>
      </div>

      <PiePanel
        label="Kilos de ternero por vaca entorada"
        value={`${formatKg(cadena.kilosPorVacaEntorada, { unit: false, decimals: 1 })} kg · ${formatKg(cadena.pesoDestetePromedio, { unit: false, decimals: 1 })} kg de destete`}
      />
    </Panel>
  );
}
