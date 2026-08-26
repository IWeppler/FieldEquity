"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  RiArrowUpSLine,
  RiArrowDownSLine,
  RiExpandUpDownLine,
} from "@remixicon/react";

import { cn } from "@/lib/utils";
import type { Direccion } from "@/lib/tabla";

/**
 * Cabecera clickeable de una columna ordenable.
 *
 * Igual que Pagination y DataTableToolbar, el estado vive en la URL
 * (`?orden=cabezas&dir=desc`), no en useState: el link se comparte, recargar no
 * pierde el orden, y cuando los datos vengan de Supabase el `.order()` los lee
 * del mismo lugar.
 *
 * Tres clicks recorren asc, desc y sin orden — volver al orden original de la
 * lista tiene que ser tan fácil como salir de él.
 */

export type DataTableSortHeaderProps = {
  /** Clave de la columna en la URL. */
  columna: string;
  label: string;
  /** Orden vigente, si es sobre ESTA columna. */
  dir?: Direccion | null;
  /** Alinea el contenido a la derecha, como las celdas numéricas. */
  numeric?: boolean;
  ordenParam?: string;
  dirParam?: string;
  className?: string;
};

export function DataTableSortHeader({
  columna,
  label,
  dir = null,
  numeric,
  ordenParam = "orden",
  dirParam = "dir",
  className,
}: DataTableSortHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // asc → desc → sin orden.
  const siguiente: Direccion | null =
    dir === "asc" ? "desc" : dir === "desc" ? null : "asc";

  function alternar() {
    const params = new URLSearchParams(searchParams.toString());
    if (siguiente === null) {
      params.delete(ordenParam);
      params.delete(dirParam);
    } else {
      params.set(ordenParam, columna);
      params.set(dirParam, siguiente);
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const Icono =
    dir === "asc"
      ? RiArrowUpSLine
      : dir === "desc"
        ? RiArrowDownSLine
        : RiExpandUpDownLine;

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={`Ordenar por ${label}`}
      className={cn(
        "group/sort inline-flex items-center gap-1 uppercase",
        "hover:text-text-primary focus-visible:text-text-primary focus-visible:outline-none",
        numeric && "flex-row-reverse",
        className,
      )}
    >
      {label}
      <Icono
        size={14}
        aria-hidden
        className={cn(
          "shrink-0",
          // La flecha neutra solo aparece al pasar por encima: nueve flechas
          // grises fijas ensucian la cabecera y no dicen nada.
          dir ? "opacity-100" : "opacity-0 group-hover/sort:opacity-60",
        )}
      />
    </button>
  );
}
