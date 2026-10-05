"use client";

import { useState } from "react";

import { LineChart } from "./line-chart";
import { Line } from "./line";
import { Grid } from "./grid";
import { XAxis } from "./x-axis";
import { YAxis } from "./y-axis";
import { ChartTooltip } from "./tooltip";
import type { PuntoTrimestral } from "@/lib/dominio";
import { formatDelta, formatHead, formatKg, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * La hacienda del campo, un punto por conteo: en kilos, en dólares o en cabezas.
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
/**
 * Tres formas de medir el mismo ganado.
 *
 * El valor en dólares se mueve por dos razones —- más hacienda o mejor precio
 * —- y sin las otras dos medidas no se sabe cuál fue. Las cabezas solas
 * tampoco alcanzan: mezclan terneros con vacas. Los kilos en pie son lo que
 * el campo produce, y por eso van primero.
 */
type Medida = "kilos" | "hacienda" | "cabezas";

const MEDIDAS: {
  key: Medida;
  label: string;
  eje: (v: number) => string;
  valor: (v: number) => string;
}[] = [
  {
    key: "kilos",
    label: "Kilos en pie",
    eje: (v) => `${Math.round(v / 1000).toLocaleString("es-AR")} t`,
    valor: (v) => formatKg(v, { decimals: 0 }),
  },
  {
    key: "hacienda",
    label: "Valor USD",
    eje: (v) => `${Math.round(v / 1000).toLocaleString("es-AR")}k`,
    valor: (v) => formatUSD(v),
  },
  {
    key: "cabezas",
    label: "Cabezas",
    eje: (v) => formatHead(v),
    valor: (v) => formatHead(v),
  },
];

export function HaciendaChart({ serie }: { serie: PuntoTrimestral[] }) {
  const [medida, setMedida] = useState<Medida>("kilos");
  const m = MEDIDAS.find((x) => x.key === medida)!;

  // Serie que atraviesa el tiempo, así que el valor va SIEMPRE en dólares. En
  // pesos nominales subiría por la devaluación y no porque haya más hacienda.
  const data = serie.map((p) => ({
    date: new Date(`${p.mes}-01T00:00:00`),
    hacienda: p.hacienda,
    cabezas: p.cabezas ?? null,
    kilos: p.kilos ?? null,
    etiqueta: `${p.trimestre} ${p.ejercicio}`,
  }));

  // Cuánto cambió del primer conteo al último, en la medida elegida.
  const primero = Number(data[0]?.[medida] ?? 0);
  const ultimo = Number(data.at(-1)?.[medida] ?? 0);
  const variacion = primero > 0 ? ultimo / primero - 1 : null;

  // Con siete conteos, pedir siete etiquetas encima las pisa: "jun 26" y
  // "ago 26" caen a pocos píxeles una de otra. Cuatro alcanzan para ubicarse.
  const ticks = Math.min(4, serie.length);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2">
        <div
          role="tablist"
          aria-label="Medida"
          className="bg-surface flex rounded-md p-0.5"
        >
          {MEDIDAS.map((x) => (
            <button
              key={x.key}
              type="button"
              role="tab"
              aria-selected={medida === x.key}
              onClick={() => setMedida(x.key)}
              className={cn(
                "text-caption rounded-sm px-2.5 py-1 transition-colors",
                medida === x.key
                  ? "bg-background text-text-primary font-semibold shadow-sm"
                  : "text-text-secondary hover:text-text-primary",
              )}
            >
              {x.label}
            </button>
          ))}
        </div>
        {variacion !== null && (
          <p className="text-caption text-text-muted">
            <span
              data-numeric
              className={cn(
                "font-semibold",
                variacion >= 0 ? "text-accent-text" : "text-danger-foreground",
              )}
            >
              {formatDelta(variacion)}
            </span>{" "}
            desde el primer conteo
          </p>
        )}
      </div>

      {/* animationDuration={0}: montamos directo en ready con datos fijos, así
          que el reveal nunca arranca y el trazo quedaría sin pintar. La key
          remonta el gráfico al cambiar de medida: cada una tiene su escala. */}
      <LineChart
        key={medida}
        data={data}
        xDataKey="date"
        // Sin aspect ratio: el gráfico toma el alto del panel. La fila la mide
        // la card de al lado, y con una proporción fija acá el panel quedaba
        // más alto que el dibujo y le sobraba una banda vacía abajo.
        className="min-h-[240px] flex-1"
        animationDuration={0}
        yBaseline="auto"
        margin={{ top: 16, right: 24, bottom: 30, left: 56 }}
      >
        <Grid />
        <XAxis numTicks={ticks} />
        {/* Un trazo sin escala es decoración: el eje dice cuánto vale cada
            punto antes de que nadie pase el mouse. */}
        <YAxis numTicks={4} formatValue={m.eje} />
        <Line dataKey={medida} strokeWidth={2} showMarkers fadeEdges={false} />
        <ChartTooltip
          rows={(p) => [
            {
              color: "var(--chart-1)",
              label: String(p.etiqueta ?? "Conteo"),
              value: m.valor(Number(p[medida])),
            },
            ...MEDIDAS.filter((x) => x.key !== medida && p[x.key] != null).map(
              (x) => ({
                color: "transparent",
                label: x.label,
                value: x.valor(Number(p[x.key])),
              }),
            ),
            ...(p.cabezas && p.kilos
              ? [
                  {
                    color: "transparent",
                    label: "Peso promedio",
                    value: formatKg(Number(p.kilos) / Number(p.cabezas), {
                      decimals: 0,
                    }),
                  },
                ]
              : []),
          ]}
        />
      </LineChart>
    </div>
  );
}
