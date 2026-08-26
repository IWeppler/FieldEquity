"use client";

import { useMoneda, type Moneda } from "@/components/moneda/moneda-provider";
import { cn } from "@/lib/utils";

/**
 * Pesos o dólares, para toda la app.
 *
 * Dos botones y no un toggle de un estado: un switch obliga a acordarse de qué
 * lado es cuál, y acá la moneda equivocada no se nota hasta que alguien lee un
 * número tres órdenes de magnitud corrido.
 *
 * Sin cotización cargada no hay nada que elegir —- el control queda
 * deshabilitado en dólares en vez de ofrecer pesos que no se pueden calcular.
 */

const OPCIONES: { valor: Moneda; label: string; titulo: string }[] = [
  { valor: "ARS", label: "$", titulo: "Ver en pesos" },
  { valor: "USD", label: "USD", titulo: "Ver en dólares" },
];

export function SwitchMoneda({ className }: { className?: string }) {
  const { moneda, cambiar, tipoCambio } = useMoneda();
  const sinCotizacion = tipoCambio === null;

  return (
    <div
      role="group"
      aria-label="Moneda"
      className={cn(
        "border-border bg-surface inline-flex shrink-0 items-center rounded-md border p-0.5",
        className,
      )}
    >
      {OPCIONES.map((o) => {
        const activa = moneda === o.valor;
        return (
          <button
            key={o.valor}
            type="button"
            onClick={() => cambiar(o.valor)}
            disabled={sinCotizacion}
            aria-pressed={activa}
            title={sinCotizacion ? "Falta cargar la cotización" : o.titulo}
            className={cn(
              "text-caption rounded-sm px-2 py-1 font-medium transition-colors",
              activa
                ? "bg-background text-text-primary shadow-elev-1"
                : "text-text-muted hover:text-text-primary",
              sinCotizacion && "cursor-not-allowed opacity-50",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
