"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RiSearchLine, RiCloseLine } from "@remixicon/react";

import { cn } from "@/lib/utils";

/**
 * Barra de búsqueda y filtros de una tabla.
 *
 * NO sabe de dominio: cada tabla declara qué filtros expone y con qué opciones.
 * El componente solo los pinta y los escribe en la URL, igual que Pagination,
 * así la página los lee de `searchParams` y mañana la query de Supabase los
 * consume del mismo lugar.
 *
 * Cualquier cambio de búsqueda o filtro vuelve a la página 1: quedarse en la
 * página 4 de un resultado que ahora tiene dos filas muestra una tabla vacía y
 * parece que no hay datos.
 */

export type FiltroOpcion = { value: string; label: string };

export type FiltroDef = {
  /** Nombre del parámetro en la URL. */
  key: string;
  /** Rótulo visible. */
  label: string;
  opciones: FiltroOpcion[];
};

export type DataTableToolbarProps = {
  /** Buscador. Omitilo si la tabla no se busca. */
  busqueda?: { key?: string; placeholder: string };
  /** Filtros que expone ESTA tabla. */
  filtros?: FiltroDef[];
  /** Parámetro de paginación a resetear cuando cambia un filtro. */
  paginaParam?: string;
  className?: string;
};

export function DataTableToolbar({
  busqueda,
  filtros = [],
  paginaParam = "pagina",
  className,
}: DataTableToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const claveBusqueda = busqueda?.key ?? "q";
  const valorURL = searchParams.get(claveBusqueda) ?? "";

  // Estado local para que escribir no dispare una navegación por tecla.
  const [texto, setTexto] = useState(valorURL);
  useEffect(() => setTexto(valorURL), [valorURL]);

  function escribirParams(cambios: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(cambios)) {
      if (v === null || v === "") params.delete(k);
      else params.set(k, v);
    }
    params.delete(paginaParam);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // Debounce: la búsqueda viaja 300ms después de la última tecla.
  useEffect(() => {
    if (texto === valorURL) return;
    const t = setTimeout(() => escribirParams({ [claveBusqueda]: texto }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto]);

  const hayFiltrosActivos =
    valorURL !== "" || filtros.some((f) => searchParams.get(f.key));

  return (
    <div
      className={cn(
        "border-border flex flex-wrap items-center gap-2 border-b px-4 py-3",
        className,
      )}
    >
      {busqueda && (
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <RiSearchLine
            size={16}
            aria-hidden
            className="text-text-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />
          <input
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={busqueda.placeholder}
            aria-label={busqueda.placeholder}
            className={cn(
              "border-border bg-background text-body-sm text-text-primary h-9 w-full rounded-md border pr-3 pl-9",
              "placeholder:text-text-muted focus-visible:border-accent-text focus-visible:outline-none",
            )}
          />
        </div>
      )}

      {filtros.map((f) => {
        const valor = searchParams.get(f.key) ?? "";
        return (
          <div key={f.key}>
            <label htmlFor={`filtro-${f.key}`} className="sr-only">
              {f.label}
            </label>
            <select
              id={`filtro-${f.key}`}
              value={valor}
              onChange={(e) => escribirParams({ [f.key]: e.target.value })}
              className={cn(
                "border-border bg-background text-body-sm h-9 rounded-md border px-2.5",
                "focus-visible:border-accent-text focus-visible:outline-none",
                valor ? "text-text-primary" : "text-text-muted",
              )}
            >
              <option value="">{f.label}: todos</option>
              {f.opciones.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        );
      })}

      {hayFiltrosActivos && (
        <button
          type="button"
          onClick={() =>
            escribirParams(
              Object.fromEntries([
                [claveBusqueda, null],
                ...filtros.map((f) => [f.key, null] as const),
              ]),
            )
          }
          className="text-caption text-text-secondary hover:text-text-primary inline-flex h-9 items-center gap-1 px-2"
        >
          <RiCloseLine size={15} aria-hidden />
          Limpiar
        </button>
      )}
    </div>
  );
}
