import { cn } from "@/lib/utils";
import { formatHead, formatKg } from "@/lib/format";

export type HeadCountProps = {
  /** Cabezas. Siempre entero. */
  head: number;
  /** Kilos totales o promedio, según `kgLabel`. Opcional. */
  kg?: number;
  /** Qué son esos kilos. Por defecto "kg" a secas. */
  kgLabel?: string;
  /** Oculta la palabra "cabezas" cuando la columna ya lo dice. */
  bare?: boolean;
  className?: string;
};

/**
 * Cabezas y kilos con la misma disciplina numérica que la plata: tabular,
 * es-AR, un solo lugar donde se decide el formato.
 */
export function HeadCount({
  head,
  kg,
  kgLabel,
  bare = false,
  className,
}: HeadCountProps) {
  return (
    <span className={cn("inline-flex items-baseline gap-1.5", className)}>
      <span data-numeric className="whitespace-nowrap text-text-primary">
        {formatHead(head)}
      </span>
      {!bare && (
        <span className="text-text-muted text-body-sm">
          {head === 1 ? "cabeza" : "cabezas"}
        </span>
      )}
      {kg !== undefined && (
        <span
          data-numeric
          className="text-text-muted text-body-sm whitespace-nowrap"
        >
          · {formatKg(kg)}
          {kgLabel ? ` ${kgLabel}` : ""}
        </span>
      )}
    </span>
  );
}
