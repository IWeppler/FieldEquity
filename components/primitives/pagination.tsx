"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react";

import { cn } from "@/lib/utils";
import { formatHead } from "@/lib/format";

/**
 * Paginación reutilizable.
 *
 * El estado vive en la URL (`?pagina=2`), no en useState. Tres razones:
 * recargar no te devuelve a la página 1, el link se puede compartir, y cuando
 * los datos vengan de Supabase la query los va a leer del mismo lugar sin que
 * haya que rehacer el componente.
 *
 * No sabe de dominio: recibe totales y devuelve navegación.
 */

export type PaginationProps = {
  /** Página actual, empezando en 1. */
  page: number;
  /** Filas por página. */
  pageSize: number;
  /** Total de filas DESPUÉS de filtrar. */
  total: number;
  /** Nombre del parámetro en la URL. Permite dos tablas en una misma pantalla. */
  paramName?: string;
  /** Cómo llamar a lo que se cuenta: "ventas", "movimientos". */
  unidad?: string;
  className?: string;
};

export function Pagination({
  page,
  pageSize,
  total,
  paramName = "pagina",
  unidad = "filas",
  className,
}: PaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const paginas = Math.max(1, Math.ceil(total / pageSize));
  const actual = Math.min(Math.max(1, page), paginas);
  const desde = total === 0 ? 0 : (actual - 1) * pageSize + 1;
  const hasta = Math.min(actual * pageSize, total);

  function irA(destino: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (destino <= 1) {
      params.delete(paramName);
    } else {
      params.set(paramName, String(destino));
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // Una sola página: mostramos el conteo igual, pero sin controles muertos.
  const conControles = paginas > 1;

  return (
    <div
      className={cn(
        "border-border flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-4 py-3",
        className,
      )}
    >
      <p className="text-caption text-text-muted">
        {total === 0 ? (
          `Sin ${unidad}`
        ) : (
          <>
            <span data-numeric>
              {formatHead(desde)}–{formatHead(hasta)}
            </span>{" "}
            de <span data-numeric>{formatHead(total)}</span> {unidad}
          </>
        )}
      </p>

      {conControles && (
        <div className="flex items-center gap-1">
          <PageButton
            onClick={() => irA(actual - 1)}
            disabled={actual === 1}
            label="Página anterior"
          >
            <RiArrowLeftSLine size={18} aria-hidden />
          </PageButton>

          {paginasVisibles(actual, paginas).map((p, i) =>
            p === null ? (
              <span
                key={`gap-${i}`}
                className="text-caption text-text-muted px-1"
                aria-hidden
              >
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => irA(p)}
                aria-current={p === actual ? "page" : undefined}
                aria-label={`Página ${p}`}
                data-numeric
                className={cn(
                  "text-caption h-9 min-w-9 rounded-md px-2 transition-colors",
                  p === actual
                    ? "bg-accent-tint text-accent-text font-semibold"
                    : "text-text-secondary hover:bg-surface",
                )}
              >
                {p}
              </button>
            ),
          )}

          <PageButton
            onClick={() => irA(actual + 1)}
            disabled={actual === paginas}
            label="Página siguiente"
          >
            <RiArrowRightSLine size={18} aria-hidden />
          </PageButton>
        </div>
      )}
    </div>
  );
}

function PageButton({
  onClick,
  disabled,
  label,
  children,
}: {
  onClick: () => void;
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "text-text-secondary flex h-9 w-9 items-center justify-center rounded-md transition-colors",
        "hover:bg-surface disabled:pointer-events-none disabled:opacity-35",
      )}
    >
      {children}
    </button>
  );
}

/**
 * Ventana de páginas alrededor de la actual. `null` es una elipsis.
 * Hasta 7 páginas se muestran todas; de ahí en más se recorta el medio.
 */
function paginasVisibles(actual: number, total: number): (number | null)[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const set = new Set<number>([1, total, actual, actual - 1, actual + 1]);
  const ordenadas = [...set]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);

  const salida: (number | null)[] = [];
  let previa = 0;
  for (const p of ordenadas) {
    if (previa && p - previa > 1) salida.push(null);
    salida.push(p);
    previa = p;
  }
  return salida;
}
