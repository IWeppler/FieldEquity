"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RiArrowDownSLine, RiCheckLine } from "@remixicon/react";

import { elegirEjercicio } from "@/app/(app)/acciones-ejercicio";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * El ejercicio que se está mirando, en el navbar.
 *
 * Vive en el marco y no en el dashboard porque filtra TODA la app: ventas,
 * cobranzas, producción. La elección se guarda en una cookie (ver
 * `acciones-ejercicio`), así que atraviesa las pantallas; un `?ejercicio=` en
 * la URL la pisa para poder mandar un link, y al elegir acá se saca de la URL
 * para que no quede pisando la elección nueva.
 *
 * Compacto a propósito: mismo alto que el switch de moneda, al lado. Son los
 * dos controles que cambian cómo se leen todos los números.
 */
export function SelectorEjercicio({
  ejercicios,
  elegido,
  className,
}: {
  ejercicios: { etiqueta: string; desde: string; hasta: string; cerrado: boolean }[];
  /** El de la cookie. Si la URL trae otro válido, manda la URL. */
  elegido: string | null;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [cambiando, iniciar] = useTransition();

  const deLaUrl = searchParams.get("ejercicio");
  const actual =
    ejercicios.find((e) => e.etiqueta === deLaUrl) ??
    ejercicios.find((e) => e.etiqueta === elegido) ??
    ejercicios[0];

  if (!actual) return null;

  const cambiar = (etiqueta: string) =>
    iniciar(async () => {
      await elegirEjercicio(etiqueta);
      if (deLaUrl) {
        const q = new URLSearchParams(searchParams.toString());
        q.delete("ejercicio");
        router.replace(q.size ? `${pathname}?${q}` : pathname);
      }
      router.refresh();
    });

  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Ejercicio ${actual.etiqueta}. Cambiar de ejercicio`}
        title={`Ejercicio ${actual.etiqueta}: del ${formatDate(actual.desde)} al ${formatDate(actual.hasta)}`}
        className={cn(
          "border-border bg-surface text-caption text-text-primary inline-flex h-[30px] shrink-0 items-center gap-1 rounded-md border pr-1.5 pl-2.5 font-medium press",
          "hover:border-border-strong focus-visible:border-accent-text focus-visible:outline-none",
          cambiando && "opacity-60",
          className,
        )}
      >
        <span className="text-text-muted">Ejercicio</span>
        <span data-numeric>{actual.etiqueta}</span>
        <RiArrowDownSLine size={14} className="text-text-muted" aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="border-border bg-background w-56 gap-0 rounded-md border p-1 shadow-md ring-0"
      >
        <ul className="flex max-h-80 flex-col overflow-y-auto">
          {ejercicios.map((e) => {
            const esActual = e.etiqueta === actual.etiqueta;
            return (
              <li key={e.etiqueta}>
                <button
                  type="button"
                  onClick={() => cambiar(e.etiqueta)}
                  disabled={cambiando || esActual}
                  className={cn(
                    "hover:bg-surface flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-left transition-colors",
                    esActual ? "text-accent-text" : "text-text-secondary",
                  )}
                >
                  <span className="flex flex-col">
                    <span className="text-body-sm font-medium">{e.etiqueta}</span>
                    <span className="text-caption text-text-muted">
                      {e.cerrado ? "Cerrado" : "Abierto"} · {formatDate(e.desde).slice(3)} a{" "}
                      {formatDate(e.hasta).slice(3)}
                    </span>
                  </span>
                  {esActual && <RiCheckLine size={16} aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
