"use client";

import { useState } from "react";

import { formatUSD } from "@/lib/format";

export type CierreParaGrafico = {
  fecha: string;
  etiqueta: string;
  campos: number;
  hacienda: number;
};

const ANCHO = 760;
const ALTO = 292;
const IZQUIERDA = 58;
const DERECHA = 28;
const ARRIBA = 28;
const ABAJO = 46;
const BASE = ALTO - ABAJO;
const AREA = BASE - ARRIBA;

function eje(valor: number) {
  if (valor === 0) return "0";
  return `${(valor / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`;
}

/** Solo cierres comparables. La foto de hoy queda fuera del gráfico. */
export function HistoriaCierres({ cierres }: { cierres: CierreParaGrafico[] }) {
  const [seleccion, setSeleccion] = useState<number | null>(null);

  if (cierres.length < 2) {
    return (
      <p className="text-body-sm text-text-secondary flex min-h-64 items-center justify-center px-5 text-center">
        Hacen falta al menos dos ejercicios cerrados con valuación de campos y hacienda para mostrar una evolución comparable.
      </p>
    );
  }

  const maximo = Math.max(...cierres.map((c) => c.campos + c.hacienda));
  const techo = Math.max(500_000, Math.ceil(maximo / 500_000) * 500_000);
  const paso = (ANCHO - IZQUIERDA - DERECHA) / (cierres.length - 1);
  const x = (i: number) => IZQUIERDA + paso * i;
  const y = (v: number) => BASE - (v / techo) * AREA;
  const puntos = cierres.map((c, i) => `${x(i)},${y(c.campos + c.hacienda)}`).join(" ");
  const indice = seleccion ?? cierres.length - 1;
  const elegido = cierres[indice];
  const total = elegido.campos + elegido.hacienda;

  return (
    <div className="min-w-0">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          className="h-auto min-h-[230px] w-full min-w-[540px]"
          role="group"
          aria-label="Evolución de campos y hacienda en ejercicios cerrados. Seleccioná un cierre para ver su composición."
        >
          {[0, 1, 2, 3, 4].map((i) => {
            const valor = (techo * i) / 4;
            return (
              <g key={i}>
                <line x1={IZQUIERDA} x2={ANCHO - DERECHA} y1={y(valor)} y2={y(valor)} stroke="var(--border)" strokeDasharray={i === 0 ? undefined : "3 5"} />
                <text x={IZQUIERDA - 12} y={y(valor) + 4} textAnchor="end" fill="var(--text-muted)" fontSize="11">{eje(valor)}</text>
              </g>
            );
          })}

          {cierres.map((c, i) => {
            const anchoBarra = Math.min(40, paso * 0.34);
            const activo = i === indice;
            return (
              <g key={`${c.fecha}-${c.etiqueta}`}>
                <rect x={x(i) - anchoBarra / 2} y={y(c.campos)} width={anchoBarra} height={BASE - y(c.campos)} rx="3" fill="var(--serie-campos)" />
                <rect x={x(i) - anchoBarra / 2} y={y(c.campos + c.hacienda)} width={anchoBarra} height={y(c.campos) - y(c.campos + c.hacienda)} rx="3" fill="var(--serie-hacienda)" />
                <text x={x(i)} y={BASE + 26} textAnchor="middle" fill={activo ? "var(--text-primary)" : "var(--text-muted)"} fontSize="11" fontWeight={activo ? "700" : "400"}>{c.etiqueta}</text>
                <rect
                  x={x(i) - Math.max(anchoBarra, 48) / 2}
                  y={ARRIBA}
                  width={Math.max(anchoBarra, 48)}
                  height={BASE - ARRIBA}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`${c.etiqueta}: campos ${formatUSD(c.campos)}, hacienda ${formatUSD(c.hacienda)}, total ${formatUSD(c.campos + c.hacienda)}`}
                  onMouseEnter={() => setSeleccion(i)}
                  onFocus={() => setSeleccion(i)}
                  onClick={() => setSeleccion(i)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSeleccion(i);
                    }
                  }}
                  className="cursor-pointer outline-none focus-visible:stroke-[var(--text-primary)] focus-visible:stroke-2"
                />
              </g>
            );
          })}

          <polyline points={puntos} fill="none" stroke="var(--serie-total)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" pointerEvents="none" />
          {cierres.map((c, i) => (
            <circle key={c.fecha} cx={x(i)} cy={y(c.campos + c.hacienda)} r={i === indice ? 5.5 : 3.5} fill="var(--background)" stroke="var(--serie-total)" strokeWidth={i === indice ? 2.5 : 2} pointerEvents="none" />
          ))}
        </svg>
      </div>

      <div className="border-border mt-1 grid gap-4 border-t px-2 pt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <p className="text-label text-text-muted uppercase tracking-wide">Cierre {elegido.etiqueta}</p>
          <p data-numeric className="text-text-primary mt-1 text-2xl font-semibold tabular-nums tracking-tight">{formatUSD(total)}</p>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-caption text-text-secondary">
          <span><span className="mr-2 inline-block size-2.5 rounded-sm bg-serie-campos" />Campos <strong data-numeric className="text-text-primary ml-1 tabular-nums">{formatUSD(elegido.campos)}</strong></span>
          <span><span className="mr-2 inline-block size-2.5 rounded-sm bg-serie-hacienda" />Hacienda <strong data-numeric className="text-text-primary ml-1 tabular-nums">{formatUSD(elegido.hacienda)}</strong></span>
        </div>
      </div>
    </div>
  );
}
