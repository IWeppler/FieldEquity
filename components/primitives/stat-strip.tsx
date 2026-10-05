import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { formatDelta } from "@/lib/format";
import { ConAyuda } from "@/components/primitives/info-tip";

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
        "border-border bg-card divide-border overflow-hidden rounded-lg border divide-y shadow-elev-1",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Fila de stats. En desktop se reparten en columnas divididas por hairlines
 * verticales; en mobile se apilan sin dejar huecos.
 *
 * El ancho de mobile sale de la cantidad de columnas y no es siempre 2: tres
 * celdas en dos columnas dejan media fila vacía al final, y ese hueco se lee
 * como un dato que falta. Las filas pares van de a dos, las impares apiladas.
 */
export function StatRow({
  children,
  cols = 4,
  className,
}: {
  children: ReactNode;
  /** Columnas en desktop. */
  cols?: 2 | 3 | 4 | 6;
  className?: string;
}) {
  const grilla = {
    2: "grid-cols-2 lg:grid-cols-2",
    3: "grid-cols-1 lg:grid-cols-3",
    4: "grid-cols-2 lg:grid-cols-4",
    6: "grid-cols-2 lg:grid-cols-6",
  }[cols];

  return (
    <div
      className={cn(
        // divide-x + divide-y sobre grid dibuja los hairlines entre celdas
        // sin que cada celda tenga borde propio.
        "divide-border grid divide-x divide-y",
        grilla,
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
  /** Qué es el número y de dónde sale. Se abre con el "?" al lado del rótulo. */
  ayuda?: ReactNode;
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
  /**
   * Contenido al pie de la celda: una barra, un desglose. Para cuando el dato
   * es una composicion y no un numero —- meter dos cifras separadas por una
   * barra en el lugar del numero se lee como un cociente, que es otra cosa.
   */
  pie?: ReactNode;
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
  pie,
  ayuda,
  className,
}: StatProps) {
  return (
    <div
      className={cn(
        "bg-background px-4 py-3 lg:px-5 lg:py-4",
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
        <ConAyuda ayuda={ayuda}>{label}</ConAyuda>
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
            className={cn(
              "text-caption font-semibold",
              deltaClass(delta, deltaInverted),
            )}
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
      {pie && <div className="mt-2.5">{pie}</div>}
    </div>
  );
}

/**
 * La celda destacada de la franja: el número más grande del sistema (32px).
 * Va sobre --accent-deep, la única superficie oscura, para que ancle la vista
 * sin necesitar un tamaño desmedido.
 *
 * `action` es el control que manda sobre toda la franja — hoy el selector de
 * período. Vive en la misma línea que el rótulo, a la derecha: una fila propia
 * para un solo control desperdicia una banda entera de la pantalla, y acá
 * además queda pegado a los números que filtra.
 */
export function StatHero({
  label,
  value,
  delta,
  unit,
  action,
  className,
}: {
  label: string;
  value: ReactNode;
  delta?: number;
  unit?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-accent-deep flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-4 lg:px-5",
        className,
      )}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-label text-accent-soft uppercase">{label}</p>
        {action}
      </div>
      <span
        data-numeric
        className="text-metric-xl text-on-dark font-semibold"
      >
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
