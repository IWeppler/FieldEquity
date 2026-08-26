import type { ReactNode } from "react";

import { DataTableSortHeader } from "@/components/primitives/data-table-sort";
import type { Orden } from "@/lib/tabla";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Numérica: alinea a la derecha en desktop. */
  numeric?: boolean;
  /**
   * En mobile esta columna es el título del bloque, sin label.
   * Marcá exactamente una por tabla.
   */
  primary?: boolean;
  /** En mobile, esta columna va sola en su renglón, sin label al costado. */
  fullWidth?: boolean;
  /**
   * La cabecera ordena por esta columna. La página tiene que declarar la misma
   * `key` en `ordenables` de `filtrarYPaginar`, si no el click no ordena nada.
   */
  sortable?: boolean;
};

export type DataTableProps<T> = {
  columns: Column<T>[];
  rows: T[];
  /** Clave estable por fila. */
  rowKey: (row: T, index: number) => string;
  /** Qué mostrar si no hay filas. Pasale un EmptyState. */
  empty?: ReactNode;
  /**
   * Controles de paginación. Van abajo, dentro del borde.
   * Pasale un <Pagination/> con los totales YA filtrados.
   */
  pagination?: ReactNode;
  /** Orden vigente, tal como lo devolvió `filtrarYPaginar`. */
  orden?: Orden | null;
  /**
   * Nombres de los parámetros de orden en la URL. Cambialos cuando hay dos
   * tablas en la misma pantalla, igual que `paramName` en Pagination.
   */
  ordenParam?: string;
  dirParam?: string;
  className?: string;
};

/**
 * Una sola definición de columnas, dos formas de leerla.
 *
 * Desde `md` es una tabla de verdad, con cifras alineadas por columna y
 * hairlines `--border`. Abajo de `md` cada fila se apila en un bloque con pares
 * label/valor — NO hay scroll horizontal, que es la forma más rápida de que un
 * número quede escondido fuera de pantalla justo cuando lo mirás al sol.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  empty,
  pagination,
  orden = null,
  ordenParam = "orden",
  dirParam = "dir",
  className,
}: DataTableProps<T>) {
  const primary = columns.find((c) => c.primary) ?? columns[0];
  const rest = columns.filter((c) => c !== primary);

  return (
    <div
      className={cn(
        // Borde externo + radio + overflow hidden: la tabla es un objeto
        // cerrado. Sin esto las filas se derraman en la página y no se ve
        // dónde empieza y dónde termina la grilla de datos.
        "border-border bg-background w-full overflow-hidden rounded-lg border",
        className,
      )}
    >
      {rows.length === 0 && empty ? (
        <div className="p-4">{empty}</div>
      ) : (
        <>
          {/* ------------------------------------------------ desktop: tabla */}
          <table className="hidden w-full border-collapse md:table">
            <thead>
              <tr>
                {columns.map((c) => {
                  const activa = orden?.key === c.key ? orden.dir : null;
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={
                        !c.sortable
                          ? undefined
                          : activa === "asc"
                            ? "ascending"
                            : activa === "desc"
                              ? "descending"
                              : "none"
                      }
                      className={cn(
                        "text-label border-border text-text-muted border-b px-4 py-3 uppercase",
                        c.numeric ? "text-right" : "text-left",
                      )}
                    >
                      {c.sortable ? (
                        <DataTableSortHeader
                          columna={c.key}
                          label={c.header}
                          dir={activa}
                          numeric={c.numeric}
                          ordenParam={ordenParam}
                          dirParam={dirParam}
                        />
                      ) : (
                        c.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr
                  key={rowKey(row, i)}
                  className="group/row hover:bg-surface/60"
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cn(
                        "text-body-sm border-border text-text-primary border-b px-4 py-3.5",
                        "group-last/row:border-b-0",
                        c.numeric ? "text-right" : "text-left",
                      )}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          {/* ------------------------------------------------- mobile: bloques */}
          <ul className="divide-border divide-y md:hidden">
            {rows.map((row, i) => (
              <li key={rowKey(row, i)} className="px-4 py-4">
                <p className="text-h3 text-text-primary mb-3">
                  {primary.cell(row)}
                </p>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                  {rest.map((c) =>
                    c.fullWidth ? (
                      <div key={c.key} className="col-span-2 pt-1">
                        {c.cell(row)}
                      </div>
                    ) : (
                      <div key={c.key} className="flex flex-col gap-0.5">
                        <dt className="text-label text-text-muted uppercase">
                          {c.header}
                        </dt>
                        <dd className="text-body text-text-primary">
                          {c.cell(row)}
                        </dd>
                      </div>
                    ),
                  )}
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}

      {pagination}
    </div>
  );
}
