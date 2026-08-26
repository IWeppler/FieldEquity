"use client";

import { ComposedChart } from "./composed-chart";
import { SeriesBar } from "./series-bar";
import { Line } from "./line";
import { Grid } from "./grid";
import { XAxis } from "./x-axis";
import { ChartTooltip } from "./tooltip";
import type { PuntoMensual } from "@/lib/fixtures";
import { useMoneda } from "@/components/moneda/moneda-provider";
import { formatMoneda } from "@/lib/format";

/**
 * Ingresos y gastos como barras, resultado como línea, por mes.
 *
 * El resultado va en línea y no en barra a propósito: es una magnitud derivada
 * de las otras dos, y mezclarla como tercera barra invita a leerla como un
 * tercer ingreso.
 *
 * Los colores salen de --chart-1..5, que son las series de FieldEquity.
 */
export function ResultadoChart({ serie }: { serie: PuntoMensual[] }) {
  const { moneda, aMostrar } = useMoneda();
  const dinero = (valorUSD: number) => formatMoneda(aMostrar(valorUSD), moneda);

  const data = serie.map((p) => ({
    date: new Date(`${p.mes}-01T00:00:00`),
    ingresos: p.ingresos,
    gastos: p.gastos,
    resultado: p.ingresos - p.gastos,
  }));

  // Este gráfico conserva la animación por defecto de bklit (1100ms): las
  // barras dependen de ella para crecer desde altura cero, y bajarla o
  // anularla las deja invisibles. El de área, en cambio, va sin animación
  // porque ahí el reveal no arrancaba y el trazo quedaba sin pintar.
  return (
    <ComposedChart
      data={data}
      xDataKey="date"
      aspectRatio="4 / 1"
      barGap={3}
      maxBarSize={22}
      margin={{ top: 16, right: 30, bottom: 30, left: 30 }}
    >
      <Grid />
      <XAxis numTicks={serie.length} />
      <SeriesBar dataKey="ingresos" fill="var(--chart-2)" />
      <SeriesBar dataKey="gastos" fill="var(--chart-4)" />
      <Line dataKey="resultado" stroke="var(--chart-1)" strokeWidth={2} />
      {/* Orden deliberado: ingresos y gastos primero, resultado al final,
          porque es la resta de los dos de arriba. */}
      <ChartTooltip
        rows={(p) => [
          {
            color: "var(--chart-2)",
            label: "Ingresos",
            value: dinero(Number(p.ingresos)),
          },
          {
            color: "var(--chart-4)",
            label: "Gastos",
            value: dinero(Number(p.gastos)),
          },
          {
            color: "var(--chart-1)",
            label: "Resultado",
            value: dinero(Number(p.resultado)),
          },
        ]}
      />
    </ComposedChart>
  );
}
