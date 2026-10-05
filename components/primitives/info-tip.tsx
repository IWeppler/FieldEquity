"use client";

import type { ReactNode } from "react";
import { RiQuestionLine } from "@remixicon/react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/**
 * El "?" al lado de un rótulo: qué significa el número y de dónde sale.
 *
 * Existe para que los rótulos puedan quedar cortos. "Resultado de la operación"
 * entra en una celda; la explicación de qué suma y qué resta no entra, y
 * meterla en el `unit` de abajo la volvía ilegible. Se abre con click y no con
 * hover: en el teléfono no hay hover, y es donde más se consulta.
 *
 * `tono="oscuro"` es para las superficies sobre --accent-deep, donde el gris
 * del ícono no se ve.
 */
export function InfoTip({
  children,
  titulo,
  tono = "claro",
  className,
}: {
  children: ReactNode;
  /** Opcional: repite el rótulo arriba del texto cuando el contexto no alcanza. */
  titulo?: string;
  tono?: "claro" | "oscuro";
  className?: string;
}) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={titulo ? `Qué es: ${titulo}` : "Más información"}
        className={cn(
          "inline-flex size-4 shrink-0 items-center justify-center rounded-full align-[-2px] transition-colors",
          "focus-visible:outline-accent-text focus-visible:outline-2 focus-visible:outline-offset-2",
          tono === "oscuro"
            ? "text-accent-soft/80 hover:text-accent-soft"
            : "text-text-muted hover:text-text-primary",
          className,
        )}
      >
        <RiQuestionLine size={14} aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="border-border bg-background text-text-secondary text-body-sm w-72 gap-1.5 rounded-md border p-3 normal-case shadow-md ring-0"
      >
        {titulo && (
          <p className="text-text-primary text-body-sm font-semibold">
            {titulo}
          </p>
        )}
        <div className="flex flex-col gap-1.5 leading-relaxed">{children}</div>
      </PopoverContent>
    </Popover>
  );
}

/** Rótulo con su "?" al lado, sin que el ícono rompa la línea. */
export function ConAyuda({
  children,
  ayuda,
  tono,
}: {
  children: ReactNode;
  ayuda?: ReactNode;
  tono?: "claro" | "oscuro";
}) {
  if (!ayuda) return <>{children}</>;
  return (
    <span className="inline-flex items-center gap-1">
      {children}
      <InfoTip tono={tono}>{ayuda}</InfoTip>
    </span>
  );
}
