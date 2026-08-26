import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * La caja de los bloques de análisis: borde hairline, radio 12 y un
 * encabezado con rótulo a la izquierda y contexto a la derecha.
 *
 * Existe porque el dashboard repite esa forma seis veces y el encabezado tiene
 * que quedar idéntico en todas: si un panel pone el rótulo a 13px y otro a 11,
 * la grilla deja de leerse como una sola pieza.
 */
export function Panel({
  label,
  aside,
  children,
  className,
  bodyClassName,
}: {
  label: string;
  /** Contexto a la derecha del rótulo: unidades, período, leyenda. */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        // Columna flex y no bloque: en una fila de paneles, la grilla los
        // estira todos al alto del más alto, y el cuerpo tiene que poder
        // ocupar ese sobrante en vez de dejar un hueco muerto abajo.
        "border-border bg-background flex flex-col overflow-hidden rounded-lg border",
        className,
      )}
    >
      <header className="border-border flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b px-4 py-3">
        <h2 className="text-label text-text-muted uppercase">{label}</h2>
        {aside && <div className="text-caption text-text-muted">{aside}</div>}
      </header>
      <div className={cn("min-h-0 flex-1", bodyClassName)}>{children}</div>
    </section>
  );
}

/**
 * Pie de panel sobre --accent-tint, para el total o el promedio de lo que la
 * lista de arriba viene desglosando.
 */
export function PiePanel({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="border-border bg-accent-tint flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t px-4 py-2.5">
      <span className="text-caption text-text-secondary">{label}</span>
      <span className="text-body-sm text-text-primary font-semibold">
        {value}
      </span>
    </div>
  );
}
