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
 * Un único control arriba declara contra qué se compara todo lo de abajo, así
 * ninguna celda de la franja tiene que repetir "Julio 2026".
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
  /** Etiqueta del período con el que se compara. */
  anterior: string;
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
  anterior,
  className,
}: PeriodSelectorProps) {
  const [rango, setRango] = useState<DateRange | undefined>({
    from: desde,
    to: hasta,
  });

  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
      <Popover>
        <PopoverTrigger
          className={cn(
            "border-border bg-background text-text-primary text-h2 inline-flex h-10 items-center gap-2 rounded-md border px-3",
            "hover:border-border-strong focus-visible:border-accent-text focus-visible:outline-none",
          )}
        >
          <RiCalendarLine size={17} className="text-text-muted" aria-hidden />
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
      <span className="text-caption text-text-muted">vs. {anterior}</span>
    </div>
  );
}
