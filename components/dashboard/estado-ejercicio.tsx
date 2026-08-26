"use client";

import { useState } from "react";
import { RiArrowDownSLine, RiCalendarLine, RiTimeLine } from "@remixicon/react";

import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";

/**
 * De cuándo son los números que estás por leer.
 *
 * Va arriba de todo y en banda propia porque acá los datos se cargan una vez
 * por trimestre: una cifra sin fecha se lee como "hoy" y casi nunca lo es. El
 * selector vive en esta banda y no adentro de la franja de cifras — el que
 * elige el período necesita ver contra qué fecha está eligiendo.
 */

/** Desde cuántos días de antigüedad el dato deja de ser reciente. */
const DIAS_PARA_AVISAR = 45;

export function EstadoEjercicio({
  ejercicio,
  desde,
  hasta,
  cerrado,
  dias,
  proximoCierre,
  ejercicios,
}: {
  ejercicio: string;
  desde: string;
  hasta: string;
  cerrado: boolean;
  dias: number;
  proximoCierre: string;
  ejercicios: readonly string[];
}) {
  const [elegido, setElegido] = useState(ejercicio);
  const viejo = dias >= DIAS_PARA_AVISAR;

  return (
    <div className="border-border bg-surface flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border px-4 py-2.5">
      <span className="text-body-sm text-text-primary inline-flex items-center gap-2 font-semibold">
        <RiTimeLine size={16} className="text-accent-text" aria-hidden />
        Ejercicio {elegido}
      </span>


      <Popover>
        <PopoverTrigger
          className={cn(
            "border-border bg-background text-text-primary text-body-sm ml-auto inline-flex h-9 items-center gap-2 rounded-md border px-3",
            "hover:border-border-strong focus-visible:border-accent-text focus-visible:outline-none",
          )}
        >
          <RiCalendarLine size={15} className="text-text-muted" aria-hidden />
          Ejercicio {elegido}
          <RiArrowDownSLine size={14} className="text-text-muted" aria-hidden />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-48 p-1">
          <ul className="flex flex-col">
            {ejercicios.map((e) => (
              <li key={e}>
                <button
                  type="button"
                  onClick={() => setElegido(e)}
                  className={cn(
                    "text-body-sm hover:bg-surface flex w-full items-center rounded-sm px-3 py-2 text-left transition-colors",
                    e === elegido
                      ? "text-accent-text font-semibold"
                      : "text-text-secondary",
                  )}
                >
                  Ejercicio {e}
                </button>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    </div>
  );
}
