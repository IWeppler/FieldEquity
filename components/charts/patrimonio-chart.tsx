"use client";

import { AreaChart } from "./area-chart";
import { Area } from "./area";
import { Grid } from "./grid";
import { XAxis } from "./x-axis";
import { ChartTooltip } from "./tooltip";
import type { PuntoMensual } from "@/lib/fixtures";
import { useMoneda } from "@/components/moneda/moneda-provider";
import { formatMoneda } from "@/lib/format";

/**
 * Evolución del patrimonio, un punto por mes.
 *
 * Los colores no se pasan por prop: los toma de --chart-line-primary y
 * --chart-grid, que en globals.css apuntan a tokens de FieldEquity. Cambiar
 * el verde de marca cambia el gráfico sin tocar este archivo.
 */
export function PatrimonioChart({ serie }: { serie: PuntoMensual[] }) {
  const { moneda, aMostrar } = useMoneda();
  const dinero = (valorUSD: number) => formatMoneda(aMostrar(valorUSD), moneda);

  const data = serie.map((p) => ({
    date: new Date(`${p.mes}-01T00:00:00`),
    patrimonio: p.patrimonio,
  }));

  // animationDuration={0}: el reveal de bklit solo corre en la transición
  // loading -> ready. Como montamos directo en ready con datos fijos, la
  // animación nunca arranca y el trazo queda sin pintar hasta que un evento
  // de puntero lo fuerza. Sin animación pinta de una.
  return (
    <AreaChart
      data={data}
      xDataKey="date"
      aspectRatio="4 / 1"
      animationDuration={0}
      margin={{ top: 16, right: 30, bottom: 30, left: 30 }}
    >
      <Grid />
      <XAxis numTicks={serie.length} />
      <Area dataKey="patrimonio" fillOpacity={0.18} strokeWidth={2} />
      {/* El valor pasa por formatUSD: el formateador propio de bklit imprime
          con separadores en-US y quedaría distinto del resto de la app. */}
      <ChartTooltip
        rows={(p) => [
          {
            color: "var(--chart-1)",
            label: "Patrimonio",
            value: dinero(Number(p.patrimonio)),
          },
        ]}
      />
    </AreaChart>
  );
}
