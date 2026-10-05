"use client";

import { useState } from "react";

import { LineChart } from "@/components/charts/line-chart";
import { Line } from "@/components/charts/line";
import { Grid } from "@/components/charts/grid";
import { XAxis } from "@/components/charts/x-axis";
import { YAxis } from "@/components/charts/y-axis";
import { ChartTooltip } from "@/components/charts/tooltip";
import { InfoTip } from "@/components/primitives/info-tip";
import { PanelVacio } from "@/components/dashboard/panel";
import type { IngresoEjercicio } from "@/lib/datos/patrimonio";
import { formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Lo que entró por ejercicio, separado por negocio: vender hacienda o
 * alquilar la tierra, y el total.
 *
 * Tres líneas superpuestas, como medias en un gráfico de precios: se ve si el
 * negocio crece por un lado o por el otro. Por hectárea cada una se divide por
 * SU tierra —- la venta por la ganadera, el alquiler por la alquilada, el
 * total por toda—, que es la forma de comparar producir contra alquilar.
 *
 * Colores de --serie-* (hacienda cobre, alquiler ocre, total en tinta),
 * validados para distinguirse también con daltonismo; la leyenda
 * nombra cada línea, así el color nunca es lo único.
 */

const SERIES = [
  { key: "ventas", label: "Ventas de hacienda", color: "var(--serie-hacienda)" },
  { key: "alquiler", label: "Alquiler", color: "var(--serie-alquiler)" },
  { key: "total", label: "Total", color: "var(--serie-total)" },
] as const;

type Medida = "usd" | "ha";

export function IngresosEjercicio({ filas }: { filas: IngresoEjercicio[] }) {
  const [medida, setMedida] = useState<Medida>("usd");

  const porHa = (monto: number, ha: number) => (ha > 0 ? monto / ha : null);
  const puntos = filas
    .map((f) => ({
      date: new Date(`${f.hasta}T12:00:00`),
      etiqueta: f.etiqueta,
      ventas: medida === "usd" ? f.ventas : porHa(f.ventas, f.haGanaderas),
      alquiler:
        medida === "usd" ? f.alquiler : f.alquiler ? porHa(f.alquiler, f.haAlquiladas) : 0,
      total:
        medida === "usd"
          ? f.ventas + f.alquiler
          : porHa(f.ventas + f.alquiler, f.haTotales),
    }))
    // Por hectárea, sin superficie cargada para ese año no hay división
    // posible: el año no se dibuja en vez de dibujarse en cero.
    .filter((p) => p.ventas !== null && p.alquiler !== null && p.total !== null);

  const hayAlquiler = filas.some((f) => f.alquiler > 0);
  const valor = (v: number) =>
    medida === "usd" ? formatUSD(v) : `${formatUSD(v, { decimals: 1 })}/ha`;

  return (
    <section className="border-border bg-background flex flex-col overflow-hidden rounded-lg border">
      <header className="border-border flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3">
        <h3 className="text-label text-text-muted inline-flex items-center gap-1 uppercase">
          Ingresos por ejercicio
          <InfoTip>
            <p>
              Lo que entró en cada ejercicio (julio a junio), en dólares:
              ventas de hacienda (bruto), alquiler cobrado y el total.
            </p>
            <p>
              <strong>Por hectárea</strong> divide cada línea por su tierra: la
              venta por las hectáreas ganaderas, el alquiler por las
              alquiladas, el total por todas. Así se compara cuánto deja una
              hectárea criando contra una alquilada.
            </p>
            {!hayAlquiler && (
              <p>
                Todavía no hay cobros de alquiler cargados: la línea del
                alquiler va en cero hasta que se carguen.
              </p>
            )}
          </InfoTip>
        </h3>
        <div role="group" aria-label="Medida" className="bg-surface flex rounded-md p-0.5">
          {(
            [
              ["usd", "USD"],
              ["ha", "USD por ha"],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              aria-pressed={medida === k}
              onClick={() => setMedida(k)}
              className={cn(
                "text-caption rounded-sm px-2.5 py-1 press",
                medida === k
                  ? "bg-background text-text-primary font-semibold shadow-sm"
                  : "text-text-secondary hover:text-text-primary",
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </header>

      {puntos.length >= 2 ? (
        <div className="min-h-0 flex-1 p-1">
          <LineChart
            key={medida}
            data={puntos}
            xDataKey="date"
            className="h-full min-h-[240px]"
            animationDuration={0}
            margin={{ top: 16, right: 24, bottom: 30, left: 56 }}
          >
            <Grid />
            <XAxis numTicks={Math.min(8, puntos.length)} />
            <YAxis
              numTicks={4}
              formatValue={(v) =>
                medida === "usd"
                  ? `${Math.round(v / 1000).toLocaleString("es-AR")}k`
                  : Math.round(v).toLocaleString("es-AR")
              }
            />
            {SERIES.map((s) => (
              <Line
                key={s.key}
                dataKey={s.key}
                stroke={s.color}
                strokeWidth={2}
                showMarkers
                fadeEdges={false}
              />
            ))}
            <ChartTooltip
              rows={(p) => [
                ...SERIES.map((s, i) => ({
                  color: s.color,
                  label: i === 0 ? `${s.label} · ${String(p.etiqueta)}` : s.label,
                  value: valor(Number(p[s.key])),
                })),
              ]}
            />
          </LineChart>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 px-3 pb-2">
            {SERIES.map((s) => (
              <li
                key={s.key}
                className="text-caption text-text-secondary inline-flex items-center gap-1.5"
              >
                <span className="h-0.5 w-4 rounded-full" style={{ background: s.color }} aria-hidden />
                {s.label}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <PanelVacio>
          Hacen falta al menos dos ejercicios con ingresos para ver la evolución.
        </PanelVacio>
      )}
    </section>
  );
}
