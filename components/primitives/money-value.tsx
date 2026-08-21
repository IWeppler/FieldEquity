import { cn } from "@/lib/utils";
import { formatUSD, type MoneyOptions } from "@/lib/format";

type Tone = "default" | "muted" | "positive" | "negative" | "debt";

const TONE: Record<Tone, string> = {
  default: "text-text-primary",
  muted: "text-text-muted",
  positive: "text-accent-text",
  negative: "text-danger-foreground",
  debt: "text-debt-foreground",
};

export type MoneyValueProps = MoneyOptions & {
  value: number;
  tone?: Tone;
  className?: string;
  /** Deja de ser inline y ocupa la línea. Útil en las celdas apiladas de mobile. */
  block?: boolean;
};

/**
 * El único componente de plata de la app. Siempre USD, siempre tabular,
 * siempre es-AR.
 *
 * `data-numeric` engancha la regla de `font-variant-numeric: tabular-nums` que
 * ya vive en globals.css, así no se repite la declaración por componente.
 */
export function MoneyValue({
  value,
  tone = "default",
  decimals,
  signed,
  block = false,
  className,
}: MoneyValueProps) {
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
      {formatUSD(value, { decimals, signed })}
    </span>
  );
}
