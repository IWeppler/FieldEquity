"use client";

import { useMoneda } from "@/components/moneda/moneda-provider";
import { cn } from "@/lib/utils";
import { formatMoneda } from "@/lib/format";

/**
 * De dónde salió el resultado del ejercicio.
 *
 * Tres términos y no dos: las ventas, los gastos y la hacienda que quedó en el
 * campo. Esa tercera línea es la que evita que un ejercicio con pocas ventas
 * parezca un mal ejercicio — con carga trimestral y ventas esporádicas, medir
 * solo la caja da una lectura falsa la mayor parte del tiempo.
 *
 * Todas las barras se escalan contra el resultado, no contra la mayor de
 * ellas: así el largo de cada una dice qué parte del resultado explica.
 */

type Termino = {
  label: string;
  monto: number;
  tono: "positivo" | "negativo" | "retenido";
};

const TONO = {
  positivo: "bg-accent-text",
  negativo: "bg-danger-foreground",
  retenido: "bg-chart-scale-04",
} as const;

export function Atribucion({
  terminos,
  resultado,
  labelResultado,
  distribucion,
  retenido,
}: {
  terminos: Termino[];
  resultado: number;
  labelResultado: string;
  /**
   * Los retiros, DEBAJO del resultado de la operación y no entre los términos.
   *
   * El resultado de la operación es cuánto ganó el campo; los retiros son qué
   * hizo la familia con esa ganancia. Meterlos en la misma barra que sanidad y
   * alimentación hace ilegible la única línea que mide gestión.
   */
  distribucion?: { label: string; monto: number };
  /** Lo que quedó adentro después de los retiros. */
  retenido?: { label: string; monto: number };
}) {
  const escala = Math.max(resultado, ...terminos.map((t) => Math.abs(t.monto)));
  const { moneda, aMostrar } = useMoneda();

  // Sin símbolo: la columna ya está encabezada por la moneda y repetirlo en
  // cada renglón es ruido en una lista de tres.
  const cifra = (valorUSD: number) =>
    formatMoneda(aMostrar(valorUSD), moneda, { decimals: 0 }).replace(
      /^(USD |[$] )/,
      "",
    );

  return (
    <div className="flex flex-col gap-3.5 p-4">
      {terminos.map((t) => (
        <div key={t.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body-sm text-text-secondary">{t.label}</span>
            <span
              data-numeric
              className={cn(
                "text-body-sm font-semibold",
                t.tono === "negativo"
                  ? "text-danger-foreground"
                  : "text-text-primary",
              )}
            >
              {t.monto < 0 ? "−" : "+"}
              {cifra(Math.abs(t.monto))}
            </span>
          </div>
          <div className="bg-accent-tint mt-1.5 h-2.5 overflow-hidden rounded-xs">
            <div
              className={cn("h-full rounded-xs", TONO[t.tono])}
              style={{ width: `${(Math.abs(t.monto) / escala) * 100}%` }}
            />
          </div>
        </div>
      ))}

      <div className="border-border border-t pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-body-sm text-text-primary font-semibold">
            {labelResultado}
          </span>
          <span data-numeric className="text-h2 text-text-primary">
            {cifra(resultado)}
          </span>
        </div>
      </div>

      {/* Abajo de la línea: qué hizo la familia con esa ganancia. Barra propia
          y no un término más —- son dos preguntas distintas y solo la de
          arriba mide cómo se administró el campo. */}
      {distribucion && (
        <div className="border-border -mx-4 -mb-4 mt-1 border-t px-4 pt-3 pb-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body-sm text-text-secondary">
              {distribucion.label}
            </span>
            <span
              data-numeric
              className="text-body-sm text-danger-foreground font-semibold"
            >
              −{cifra(Math.abs(distribucion.monto))}
            </span>
          </div>
          <div className="bg-accent-tint mt-1.5 h-2.5 overflow-hidden rounded-xs">
            <div
              className="bg-danger-foreground h-full rounded-xs"
              style={{
                width: `${(Math.abs(distribucion.monto) / escala) * 100}%`,
              }}
            />
          </div>

          {retenido && (
            <div className="mt-3 flex items-baseline justify-between gap-3">
              <span className="text-caption text-text-muted uppercase">
                {retenido.label}
              </span>
              <span
                data-numeric
                className="text-body-sm text-text-primary font-semibold"
              >
                {cifra(retenido.monto)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
