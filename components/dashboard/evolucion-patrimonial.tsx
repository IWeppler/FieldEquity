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
import type { PuntoPatrimonio } from "@/lib/datos/patrimonio";
import { formatDelta, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Cuánto vale todo, a lo largo del tiempo, con su propio período.
 *
 * El período de este gráfico no es el ejercicio del navbar: el patrimonio se
 * lee en años, y atarlo a un solo ejercicio dejaría dos puntos. Por eso tiene
 * su selector: accesos rápidos y un desde/hasta.
 *
 * Dos líneas, como medias superpuestas: el patrimonio (campo + hacienda) y
 * el patrimonio más lo que el campo generó desde el inicio del período
 * (ventas − gastos + alquiler). La distancia entre las dos es la plata que el
 * campo produjo y ya no está adentro: se retiró o quedó en caja.
 */

/**
 * El patrimonio va en tinta (--serie-total) y no en un color de parte: es la
 * suma de campos y hacienda, y pintarlo violeta lo confundía con "Cobros" de
 * la torta de al lado. Lo generado va en el verde de marca, que en este
 * sistema es "positivo". Tinta contra verde se separa por luminancia, así que
 * sobrevive a cualquier tipo de daltonismo.
 */
const COLOR = {
  patrimonio: "var(--serie-total)",
  generado: "var(--serie-campos)",
};

const PRESETS = [
  { key: "3", label: "3 años", anios: 3 },
  { key: "5", label: "5 años", anios: 5 },
  { key: "todo", label: "Todo", anios: null },
] as const;

export function EvolucionPatrimonial({
  puntos,
}: {
  puntos: PuntoPatrimonio[];
}) {
  const anios = [
    ...new Set(puntos.map((p) => Number(p.fecha.slice(0, 4)))),
  ].sort();
  const primero = anios[0];
  const ultimo = anios.at(-1)!;
  const [desde, setDesde] = useState(primero);
  const [hasta, setHasta] = useState(ultimo);

  const visibles = puntos.filter((p) => {
    const a = Number(p.fecha.slice(0, 4));
    return a >= desde && a <= hasta;
  });
  // Lo generado se acumula desde el PRIMER punto visible: en ese punto las
  // dos líneas arrancan juntas, y la brecha es lo producido en el período.
  const acumulado = visibles.map((_, i) =>
    visibles.slice(1, i + 1).reduce((a, p) => a + p.generado, 0),
  );
  const data = visibles.map((p, i) => ({
    date: new Date(`${p.fecha}T12:00:00`),
    patrimonio: p.campos + p.hacienda,
    conGenerado: p.campos + p.hacienda + acumulado[i],
    generadoAcumulado: acumulado[i],
    campos: p.campos,
    hacienda: p.hacienda,
    etiqueta: p.etiqueta,
  }));

  const inicial = data[0]?.patrimonio ?? 0;
  const final = data.at(-1)?.patrimonio ?? 0;
  const variacion = inicial > 0 && data.length > 1 ? final / inicial - 1 : null;
  const presetActivo = PRESETS.find((p) =>
    p.anios === null
      ? desde === primero && hasta === ultimo
      : hasta === ultimo && desde === Math.max(primero, ultimo - p.anios),
  )?.key;

  const selectClase =
    "border-border bg-background text-caption h-7 rounded-md border px-1.5 focus-visible:border-accent-text focus-visible:outline-none";

  return (
    <section className="border-border bg-background flex flex-col overflow-hidden rounded-lg border">
      <header className="border-border bg-surface flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3">
        <h3 className="text-label text-text-muted inline-flex items-center gap-1 uppercase">
          Evolución patrimonial
          <InfoTip>
            <p>
              Campos a la tasación de cada momento más la hacienda valuada a
              precio de referencia, en dólares. Un punto por cada cierre de
              ejercicio, y el último es hoy.
            </p>
            <p>
              La segunda línea suma lo que el campo generó desde el inicio del
              período elegido: ventas menos gastos del negocio más alquiler
              cobrado. Esa plata no está en el patrimonio porque se retiró o
              quedó en caja; sumada, dice cuánto creció la riqueza total.
            </p>
            <p>
              La tierra sube o baja con las tasaciones, que son estimadas.
            </p>
          </InfoTip>
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Período"
            className="bg-surface flex rounded-md p-0.5"
          >
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                aria-pressed={presetActivo === p.key}
                onClick={() => {
                  setHasta(ultimo);
                  setDesde(
                    p.anios === null
                      ? primero
                      : Math.max(primero, ultimo - p.anios),
                  );
                }}
                className={cn(
                  "text-caption rounded-sm px-2.5 py-1 press",
                  presetActivo === p.key
                    ? "bg-background text-text-primary font-semibold shadow-sm"
                    : "text-text-secondary hover:text-text-primary",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <label className="text-caption text-text-muted inline-flex items-center gap-1">
            Desde
            <select
              value={desde}
              onChange={(e) =>
                setDesde(Math.min(Number(e.target.value), hasta))
              }
              className={selectClase}
            >
              {anios.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <label className="text-caption text-text-muted inline-flex items-center gap-1">
            Hasta
            <select
              value={hasta}
              onChange={(e) =>
                setHasta(Math.max(Number(e.target.value), desde))
              }
              className={selectClase}
            >
              {anios.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 pt-3">
        <span
          data-numeric
          className="text-metric text-text-primary font-semibold"
        >
          {formatUSD(final)}
        </span>
        {variacion !== null && (
          <span
            data-numeric
            className={cn(
              "text-body-sm font-semibold",
              variacion >= 0 ? "text-accent-text" : "text-danger-foreground",
            )}
          >
            {formatDelta(variacion)}
          </span>
        )}
        <span className="text-caption text-text-muted">
          {data.length > 1
            ? `desde ${data[0].etiqueta} (${formatUSD(inicial)})`
            : "elegí un período más largo para ver la variación"}
        </span>
      </div>

      {data.length >= 2 ? (
        <div className="min-h-0 flex-1 p-1">
          <LineChart
            key={`${desde}-${hasta}`}
            data={data}
            xDataKey="date"
            className="h-full min-h-[240px]"
            animationDuration={0}
            yBaseline="auto"
            margin={{ top: 16, right: 24, bottom: 30, left: 56 }}
          >
            <Grid />
            <XAxis numTicks={Math.min(6, data.length)} />
            <YAxis
              numTicks={4}
              formatValue={(v) =>
                `${(v / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`
              }
            />
            <Line
              dataKey="conGenerado"
              stroke={COLOR.generado}
              strokeWidth={2}
              showMarkers
              fadeEdges={false}
            />
            <Line
              dataKey="patrimonio"
              stroke={COLOR.patrimonio}
              strokeWidth={2}
              showMarkers
              fadeEdges={false}
            />
            <ChartTooltip
              rows={(p) => [
                {
                  color: COLOR.patrimonio,
                  label: `Patrimonio · ${String(p.etiqueta)}`,
                  value: formatUSD(Number(p.patrimonio)),
                },
                {
                  color: "transparent",
                  label: "Campos",
                  value: formatUSD(Number(p.campos)),
                },
                {
                  color: "transparent",
                  label: "Hacienda",
                  value: formatUSD(Number(p.hacienda)),
                },
                {
                  color: COLOR.generado,
                  label: "Más lo generado",
                  value: formatUSD(Number(p.conGenerado)),
                },
                {
                  color: "transparent",
                  label: "Generado en el período",
                  value: formatUSD(Number(p.generadoAcumulado)),
                },
              ]}
            />
          </LineChart>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 px-3 pb-2">
            {[
              { color: COLOR.patrimonio, label: "Patrimonio (campo + hacienda)" },
              { color: COLOR.generado, label: "Patrimonio + lo generado (ventas − gastos + alquiler)" },
            ].map((l) => (
              <li key={l.label} className="text-caption text-text-secondary inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 rounded-full" style={{ background: l.color }} aria-hidden />
                {l.label}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <PanelVacio>
          Con un solo punto no hay evolución que mostrar. Ampliá el período o
          cerrá más ejercicios en Ejercicios.
        </PanelVacio>
      )}
    </section>
  );
}
