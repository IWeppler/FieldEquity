"use client";

import { AreaChart } from "./area-chart";
import { Area } from "./area";
import { Grid } from "./grid";
import { XAxis } from "./x-axis";
import { YAxis } from "./y-axis";
import { ChartTooltip } from "./tooltip";
import type { PuntoTrimestral } from "@/lib/fixtures";
import { formatUSD } from "@/lib/format";

/**
 * Valor de la hacienda, un punto por trimestre.
 *
 * Trimestral y no mensual porque así entra el dato: dibujar los meses
 * intermedios sería inventar una curva suave sobre cuatro mediciones al año.
 * El campo no aparece en el gráfico —– es capital constante, una recta que solo
 * aplastaría la escala de lo que sí se mueve.
 *
 * Los colores salen de --chart-line-primary y --chart-grid, igual que el resto
 * de los gráficos.
 */
export function HaciendaChart({ serie }: { serie: PuntoTrimestral[] }) {
  // Serie de ocho trimestres: atraviesa el tiempo, así que va SIEMPRE en
  // dólares. Dibujarla en pesos nominales mostraría una curva que sube por la
  // devaluación y no porque haya más hacienda en el campo.
  const dinero = (valorUSD: number) => formatUSD(valorUSD);

  const data = serie.map((p) => ({
    date: new Date(`${p.mes}-01T00:00:00`),
    hacienda: p.hacienda,
    etiqueta: `${p.trimestre} ${p.ejercicio}`,
  }));

  // animationDuration={0}: montamos directo en ready con datos fijos, así que
  // el reveal nunca arranca y el trazo quedaría sin pintar. Mismo motivo que
  // en patrimonio-chart.
  return (
    <AreaChart
      data={data}
      xDataKey="date"
      aspectRatio="5 / 2"
      animationDuration={0}
      margin={{ top: 16, right: 30, bottom: 30, left: 56 }}
    >
      <Grid />
      <XAxis numTicks={serie.length} />
      {/* Un área sin escala es decoración: el eje dice cuánto vale cada punto
          antes de que nadie pase el mouse. */}
      <YAxis
        numTicks={4}
        formatValue={(v) => `${Math.round(v / 1000).toLocaleString("es-AR")}k`}
      />
      <Area dataKey="hacienda" fillOpacity={0.18} strokeWidth={2} />
      <ChartTooltip
        rows={(p) => [
          {
            color: "var(--chart-1)",
            label: String(p.etiqueta ?? "Hacienda"),
            value: dinero(Number(p.hacienda)),
          },
        ]}
      />
    </AreaChart>
  );
}
