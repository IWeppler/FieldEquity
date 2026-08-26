import { cn } from "@/lib/utils";

/**
 * Una fila con su barra de proporción: etiqueta, barra, cifra.
 *
 * La barra va DENTRO de la fila y no en una columna aparte para que el ojo
 * compare longitudes sin saltar de bloque. Se usa en composición del rodeo,
 * precio por categoría y gasto por rubro; que las tres tengan la misma forma
 * es lo que permite leerlas de un barrido.
 */
export function FilaProporcion({
  label,
  /** 0–1. Longitud de la barra. */
  proporcion,
  value,
  /** Cifra secundaria a la derecha del todo: porcentaje, peso. */
  trailing,
  /** Atenúa la barra: la fila no es parte de lo que se está midiendo. */
  atenuada = false,
  labelWidth = "w-24",
}: {
  label: string;
  proporcion: number;
  value?: string;
  trailing?: string;
  atenuada?: boolean;
  labelWidth?: string;
}) {
  const ancho = Math.max(0, Math.min(1, proporcion)) * 100;

  return (
    <div className="border-border flex items-center gap-3 border-b py-1.5 last:border-b-0">
      <span
        className={cn("text-body-sm text-text-secondary shrink-0", labelWidth)}
      >
        {label}
      </span>
      <span className="bg-accent-tint h-2 flex-1 overflow-hidden rounded-xs">
        <span
          className={cn(
            "block h-full rounded-xs",
            atenuada ? "bg-border-strong" : "bg-accent-text",
          )}
          style={{ width: `${ancho}%` }}
        />
      </span>
      {value && (
        <span
          data-numeric
          className="text-body-sm text-text-primary w-12 shrink-0 text-right font-semibold"
        >
          {value}
        </span>
      )}
      {trailing && (
        <span
          data-numeric
          className="text-caption text-text-muted w-11 shrink-0 text-right"
        >
          {trailing}
        </span>
      )}
    </div>
  );
}

/**
 * Barra apilada: la composición completa en una sola línea, arriba de la
 * lista que la desglosa.
 */
export function BarraApilada({
  partes,
}: {
  partes: { label: string; proporcion: number; color: string }[];
}) {
  return (
    <div
      className="flex h-3 overflow-hidden rounded-xs"
      role="img"
      aria-label={partes
        .map((p) => `${p.label}: ${Math.round(p.proporcion * 100)}%`)
        .join(", ")}
    >
      {partes.map((p) => (
        <span
          key={p.label}
          style={{ width: `${p.proporcion * 100}%`, background: p.color }}
        />
      ))}
    </div>
  );
}
