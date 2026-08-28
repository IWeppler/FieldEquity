"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RiArrowDownSLine, RiCalendarLine, RiTimeLine } from "@remixicon/react";

import { elegirEjercicio } from "@/app/(app)/acciones-ejercicio";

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
 *
 * El ejercicio elegido se guarda en una cookie. Antes cambiaba un `useState` y
 * ningún número se movía; después viajó en la URL y sí filtraba, pero se
 * perdía al navegar —- se elegía 2023/24, se entraba a Ventas y volvía al
 * corriente sin avisar. Con la cookie, el período atraviesa todas las
 * pantallas, y un `?ejercicio=` en la URL lo sigue pisando para poder mandar
 * un link.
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
  const viejo = dias >= DIAS_PARA_AVISAR;
  const router = useRouter();
  const [cambiando, iniciar] = useTransition();

  const cambiar = (etiqueta: string) =>
    iniciar(async () => {
      await elegirEjercicio(etiqueta);
      router.refresh();
    });

  return (
    <div className="border-border bg-surface flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border px-4 py-2.5">
      <span className="text-body-sm text-text-primary inline-flex items-center gap-2 font-semibold">
        <RiTimeLine size={16} className="text-accent-text" aria-hidden />
        Ejercicio {ejercicio}
      </span>

      <Popover>
        <PopoverTrigger
          className={cn(
            "border-border bg-background text-text-primary text-body-sm ml-auto inline-flex h-9 items-center gap-2 rounded-md border px-3",
            "hover:border-border-strong focus-visible:border-accent-text focus-visible:outline-none",
          )}
        >
          <RiCalendarLine size={15} className="text-text-muted" aria-hidden />
          Ejercicio {ejercicio}
          <RiArrowDownSLine size={14} className="text-text-muted" aria-hidden />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-48 p-1">
          <ul className="flex flex-col">
            {ejercicios.map((e) => (
              <li key={e}>
                <button
                  type="button"
                  onClick={() => cambiar(e)}
                  disabled={cambiando}
                  className={cn(
                    "text-body-sm hover:bg-surface flex w-full items-center rounded-sm px-3 py-2 text-left transition-colors",
                    e === ejercicio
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
