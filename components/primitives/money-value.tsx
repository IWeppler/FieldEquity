"use client";

import { useMoneda } from "@/components/moneda/moneda-provider";
import {
  formatMoneda,
  formatPrecioPorKg,
  type MoneyOptions,
} from "@/lib/format";
import { cn } from "@/lib/utils";

type Tone = "default" | "muted" | "positive" | "negative" | "debt";

const TONE: Record<Tone, string> = {
  default: "text-text-primary",
  muted: "text-text-muted",
  positive: "text-accent-text",
  negative: "text-danger-foreground",
  debt: "text-debt-foreground",
};

export type MoneyValueProps = MoneyOptions & {
  /** SIEMPRE en dólares: es el canónico del sistema. La moneda la pone acá. */
  value: number;
  tone?: Tone;
  /** Precio unitario: se muestra "/kg" y con los decimales que van. */
  porKg?: boolean;
  className?: string;
  /** Deja de ser inline y ocupa la línea. Útil en las celdas apiladas de mobile. */
  block?: boolean;
};

/**
 * El único componente de plata de la app. Siempre tabular, siempre es-AR, y en
 * la moneda que esté elegida en la barra —- pesos por defecto.
 *
 * Recibe dólares y muestra lo que corresponda. Que la conversión viva acá y no
 * en cada pantalla es lo que garantiza que no haya dos cifras de la misma app
 * en monedas distintas.
 *
 * `data-numeric` engancha la regla de `font-variant-numeric: tabular-nums` que
 * ya vive en globals.css, así no se repite la declaración por componente.
 */
export function MoneyValue({
  value,
  tone = "default",
  decimals,
  signed,
  porKg = false,
  block = false,
  className,
}: MoneyValueProps) {
  const { moneda, aMostrar } = useMoneda();
  const mostrado = aMostrar(value);

  return (
    <span
      data-numeric
      className={cn(
        block ? "block" : "inline-block",
        "whitespace-nowrap",
        TONE[tone],
        className,
      )}
    >
      {porKg
        ? formatPrecioPorKg(mostrado, moneda)
        : formatMoneda(mostrado, moneda, { decimals, signed })}
    </span>
  );
}
