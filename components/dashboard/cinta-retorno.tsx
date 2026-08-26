import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * La respuesta del dashboard, en una banda sobre --accent-deep.
 *
 * Tres celdas y no más: cuánto rindió, sobre qué capital, y contra qué se
 * compara. Es la única superficie oscura de la pantalla, así que ancla la
 * vista sin necesitar tipografía más grande que el resto.
 *
 * La celda que abre lleva la cifra a 32px; las otras dos van a 24 y existen
 * para que esa cifra se pueda interpretar. Sin el capital al lado, un
 * porcentaje de retorno no dice nada.
 */
export function CintaRetorno({ children }: { children: ReactNode }) {
  return (
    <div className="bg-accent-deep grid grid-cols-1 overflow-hidden rounded-md lg:grid-cols-[1.35fr_1.15fr_1fr]">
      {children}
    </div>
  );
}

export function CeldaRetorno({
  label,
  value,
  delta,
  hint,
  destacada = false,
  ultima = false,
}: {
  label: string;
  value: string;
  /** Texto ya formateado: "+1,2 pp", "+3,9%". */
  delta?: string;
  hint?: string;
  /** La primera celda: cifra a 32px. */
  destacada?: boolean;
  /** Sin divisor a la derecha. */
  ultima?: boolean;
}) {
  return (
    <div
      className={cn(
        "px-5 py-4",
        // El divisor es lima translúcido y no --border: sobre la superficie
        // oscura un hairline gris desaparece.
        !ultima &&
          "border-b border-[rgb(169_230_101/0.22)] lg:border-r lg:border-b-0",
      )}
    >
      <p className="text-label text-accent-soft uppercase">{label}</p>
      <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <span
          data-numeric
          className={cn(
            "text-background font-semibold whitespace-nowrap",
            destacada ? "text-metric-xl" : "text-metric",
          )}
        >
          {value}
        </span>
        {delta && (
          <span
            data-numeric
            className="text-body-sm text-accent-soft font-semibold"
          >
            {delta}
          </span>
        )}
      </div>
      {hint && (
        <p className="text-caption mt-1.5 text-[rgb(254_255_254/0.7)]">
          {hint}
        </p>
      )}
    </div>
  );
}
