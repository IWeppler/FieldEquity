import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { formatDelta } from "@/lib/format";

/**
 * Franja continua de stats.
 *
 * Reemplaza a la grilla de tarjetas. Seis tarjetas con borde, radio y sombra
 * propios compiten entre sí y no dejan leer ninguna: acá hay UN solo borde
 * externo y hairlines adentro, así que la vista recorre la fila como una línea
 * de terminal en vez de saltar de caja en caja.
 *
 * Cada celda muestra label, número y su delta. La comparación contra el período
 * anterior vive una sola vez arriba, en el selector, no repetida por celda.
 */

export function StatStrip({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        // Sin borde externo, sin radio, sin sombra: es una franja continua.
        // Los hairlines entre celdas son lo único que la divide.
        "bg-background divide-border divide-y",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Fila de stats. En desktop se reparten en columnas divididas por hairlines
 * verticales; en mobile caen a dos columnas con divisores en ambos ejes.
 */
export function StatRow({
  children,
  cols = 4,
  className,
}: {
  children: ReactNode;
  /** Columnas en desktop. En mobile siempre son 2. */
  cols?: 2 | 3 | 4;
  className?: string;
}) {
  const desktop = {
    2: "lg:grid-cols-2",
    3: "lg:grid-cols-3",
    4: "lg:grid-cols-4",
  }[cols];

  return (
    <div
      className={cn(
        // divide-x + divide-y sobre grid dibuja los hairlines entre celdas
        // sin que cada celda tenga borde propio.
        "divide-border grid grid-cols-2 divide-x divide-y",
        desktop,
        "lg:divide-y-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

type StatProps = {
  label: string;
  /** El número ya formateado. */
  value: ReactNode;
  /** Variación relativa: 0.042 = +4,2%. */
  delta?: number;
  /**
   * Invierte el color: subir es MALO. Para gastos, deuda o mortandad —
   * un +11,6% de gastos en verde le miente a quien lee.
   */
  deltaInverted?: boolean;
  /** Aclaración corta bajo el número: "cabezas", "47 días". */
  unit?: string;
  tone?: "default" | "debt";
  className?: string;
};

function deltaClass(delta: number | undefined, inverted: boolean) {
  if (delta === undefined || delta === 0) return "text-text-muted";
  const bueno = inverted ? delta < 0 : delta > 0;
  return bueno ? "text-accent-text" : "text-danger-foreground";
}

export function Stat({
  label,
  value,
  delta,
  deltaInverted = false,
  unit,
  tone = "default",
  className,
}: StatProps) {
  return (
    <div
      className={cn(
        "px-4 py-3 lg:px-5 lg:py-4",
        tone === "debt" && "bg-debt",
        className,
      )}
    >
      <p
        className={cn(
          "text-label uppercase",
          tone === "debt" ? "text-debt-foreground" : "text-text-muted",
        )}
      >
        {label}
      </p>
      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span
          data-numeric
          className={cn(
            // nowrap: en una celda de mobile "USD 111.860" parte en dos líneas
            // y el número deja de leerse de un golpe.
            "text-metric font-semibold whitespace-nowrap",
            tone === "debt" ? "text-debt-foreground" : "text-text-primary",
          )}
        >
          {value}
        </span>
        {delta !== undefined && (
          <span
            data-numeric
            className={cn("text-caption font-semibold", deltaClass(delta, deltaInverted))}
          >
            {formatDelta(delta)}
          </span>
        )}
      </div>
      {unit && (
        <p
          className={cn(
            "text-caption mt-0.5",
            tone === "debt" ? "text-debt-foreground/80" : "text-text-muted",
          )}
        >
          {unit}
        </p>
      )}
    </div>
  );
}

/**
 * La celda destacada de la franja: el número más grande del sistema (32px).
 * Va sobre --accent-deep, la única superficie oscura, para que ancle la vista
 * sin necesitar un tamaño desmedido.
 */
export function StatHero({
  label,
  value,
  delta,
  unit,
  className,
}: {
  label: string;
  value: ReactNode;
  delta?: number;
  unit?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-accent-deep flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-4 lg:px-5",
        className,
      )}
    >
      <p className="text-label text-accent-soft w-full uppercase">{label}</p>
      <span data-numeric className="text-metric-xl text-background font-semibold">
        {value}
      </span>
      {delta !== undefined && (
        <span
          data-numeric
          className={cn(
            "text-body-sm font-semibold",
            delta >= 0 ? "text-accent-soft" : "text-danger-foreground",
          )}
        >
          {formatDelta(delta)}
        </span>
      )}
      {unit && <span className="text-caption text-accent-soft">{unit}</span>}
    </div>
  );
}
