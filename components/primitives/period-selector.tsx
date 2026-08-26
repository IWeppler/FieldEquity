"use client";

import { useState } from "react";
import { RiCalendarLine } from "@remixicon/react";
import { es } from "react-day-picker/locale";
import type { DateRange } from "react-day-picker";

import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";

/**
 * Selector de período del dashboard.
 *
 * Un único control arriba declara el período de todo lo de abajo, así ninguna
 * celda de la franja tiene que repetir la fecha.
 *
 * No dice contra qué se compara. El rango es libre: elegido un par de fechas
 * cualquiera, "vs. Julio 2026" pasa a ser mentira, y el delta de cada métrica
 * ya se lee sin esa etiqueta.
 *
 * Es un rango y no una fecha suelta porque un período de dashboard SIEMPRE es
 * un rango, y porque el reporte de rentabilidad se va a filtrar por el mismo
 * par de fechas. Un solo concepto de período para las dos cosas.
 *
 * Hoy no filtra nada: los datos son fixtures. El estado vive acá para que la
 * query lo consuma tal cual cuando exista.
 */

export type PeriodSelectorProps = {
  /** Rango inicial. */
  desde: Date;
  hasta: Date;
  /**
   * `onDark` es la variante para --accent-deep, donde vive hoy: sobre esa
   * superficie el control se dibuja con el borde y el texto en lima en vez de
   * pintar un rectángulo blanco en el medio de la franja oscura.
   */
  tone?: "default" | "onDark";
  className?: string;
};

function rotular(rango: DateRange | undefined): string {
  if (!rango?.from) return "Elegir período";
  const desde = formatDate(rango.from.toISOString().slice(0, 10));
  if (!rango.to) return desde;
  return `${desde} – ${formatDate(rango.to.toISOString().slice(0, 10))}`;
}

export function PeriodSelector({
  desde,
  hasta,
  tone = "default",
  className,
}: PeriodSelectorProps) {
  const [rango, setRango] = useState<DateRange | undefined>({
    from: desde,
    to: hasta,
  });

  const oscuro = tone === "onDark";

  return (
    <div
      className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", className)}
    >
      <Popover>
        <PopoverTrigger
          className={cn(
            "inline-flex items-center gap-2 rounded-md border",
            oscuro
              ? "border-accent-soft/40 text-accent-soft text-body-sm hover:border-accent-soft focus-visible:border-accent-soft h-9 px-3 focus-visible:outline-none"
              : "border-border bg-background text-text-primary text-h2 hover:border-border-strong focus-visible:border-accent-text h-10 px-3 focus-visible:outline-none",
          )}
        >
          <RiCalendarLine
            size={oscuro ? 15 : 17}
            className={oscuro ? "text-accent-soft" : "text-text-muted"}
            aria-hidden
          />
          <span data-numeric>{rotular(rango)}</span>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar
            mode="range"
            locale={es}
            defaultMonth={rango?.from}
            selected={rango}
            onSelect={setRango}
            numberOfMonths={2}
            autoFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
