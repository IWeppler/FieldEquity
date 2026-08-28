"use client";

import { LineChart } from "./line-chart";
import { Line } from "./line";
import { Grid } from "./grid";
import { XAxis } from "./x-axis";
import { YAxis } from "./y-axis";
import { ChartTooltip } from "./tooltip";
import type { PuntoTrimestral } from "@/lib/dominio";
import { formatHead, formatUSD } from "@/lib/format";

/**
 * Valor de la hacienda, un punto por conteo.
 *
 * Tres decisiones que cambian lo que se lee:
 *
 *   - **Línea y no área.** El área pide base cero, y con cero la serie —- que
 *     se mueve dentro de una banda angosta —- queda aplastada contra el borde
 *     de arriba: tres cuartos del gráfico serían espacio vacío. La línea
 *     encuadra el rango (`yBaseline="auto"`) y muestra la historia que el cero
 *     escondía. A cambio, el eje ya no arranca en cero y hay que decirlo: por
 *     eso el panel aclara la escala.
 *   - **Escala temporal real.** Los conteos no están parejos —- cinco anuales
 *     y después uno a dos meses —- así que van sobre el tiempo, no en pasos
 *     iguales. Distribuirlos parejo inclinaría la pendiente a gusto del
 *     espaciado.
 *   - **Marcadores en cada punto.** Entre conteo y conteo no hay dato; la
 *     línea es un puente, no una medición continua. Los puntos dicen dónde
 *     alguien contó de verdad.
 *
 * El campo no aparece: es capital constante, una recta que solo aplastaría la
 * escala de lo que sí se mueve.
 */
export function HaciendaChart({ serie }: { serie: PuntoTrimestral[] }) {
  // Serie que atraviesa el tiempo, así que va SIEMPRE en dólares. En pesos
  // nominales subiría por la devaluación y no porque haya más hacienda.
  const data = serie.map((p) => ({
    date: new Date(`${p.mes}-01T00:00:00`),
    hacienda: p.hacienda,
    cabezas: p.cabezas ?? null,
    etiqueta: `${p.trimestre} ${p.ejercicio}`,
  }));

  // Con siete conteos, pedir siete etiquetas encima las pisa: "jun 26" y
  // "ago 26" caen a pocos píxeles una de otra. Cuatro alcanzan para ubicarse.
  const ticks = Math.min(4, serie.length);

  // animationDuration={0}: montamos directo en ready con datos fijos, así que
  // el reveal nunca arranca y el trazo quedaría sin pintar. Mismo motivo que
  // en patrimonio-chart.
  return (
    <LineChart
      data={data}
      xDataKey="date"
      // Sin aspect ratio: el gráfico toma el alto del panel. La fila la mide
      // la card de al lado, y con una proporción fija acá el panel quedaba
      // más alto que el dibujo y le sobraba una banda vacía abajo.
      className="h-full min-h-[240px]"
      animationDuration={0}
      yBaseline="auto"
      margin={{ top: 16, right: 24, bottom: 30, left: 56 }}
    >
      <Grid />
      <XAxis numTicks={ticks} />
      {/* Un trazo sin escala es decoración: el eje dice cuánto vale cada punto
          antes de que nadie pase el mouse. */}
      <YAxis
        numTicks={4}
        formatValue={(v) => `${Math.round(v / 1000).toLocaleString("es-AR")}k`}
      />
      <Line dataKey="hacienda" strokeWidth={2} showMarkers fadeEdges={false} />
      <ChartTooltip
        rows={(p) => [
          {
            color: "var(--chart-1)",
            label: String(p.etiqueta ?? "Hacienda"),
            value: formatUSD(Number(p.hacienda)),
          },
          ...(p.cabezas != null
            ? [
                {
                  color: "transparent",
                  label: "Cabezas contadas",
                  value: formatHead(Number(p.cabezas)),
                },
              ]
            : []),
        ]}
      />
    </LineChart>
  );
}
