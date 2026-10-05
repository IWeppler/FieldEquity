"use client";

import { type ReactNode, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  FormularioCarga,
  type Campo,
} from "@/components/carga/formulario-carga";
import { DataTable, type Column } from "@/components/primitives/data-table";
import {
  DataTableToolbar,
  type FiltroDef,
} from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import {
  filtrarYPaginar,
  type OpcionesTabla,
  type ParamsTabla,
} from "@/lib/tabla";

/**
 * Una tabla de operaciones con su carga adentro: buscar, filtrar, ordenar,
 * paginar y cargar una fila nueva.
 *
 * Las cuatro pantallas de carga —- movimientos, compras, ventas y gastos —-
 * hacen exactamente esto con distintas columnas, así que la mecánica vive acá y
 * cada pantalla declara sus datos.
 *
 * Filtrar y ordenar siguen viviendo en la URL. Lo que se carga vive en el
 * estado de esta sesión: todavía no hay base de datos atrás, así que la fila
 * nueva se ve, se busca y se ordena como cualquier otra, pero se pierde al
 * recargar.
 */

export type TablaConCargaProps<T> = {
  /** Las filas que ya existen. Las cargadas se les suman arriba. */
  inicial: readonly T[];
  columns: Column<T>[];
  rowKey: (row: T, index: number) => string;
  /** Búsqueda, filtros y orden, igual que en las páginas del servidor. */
  opcionesTabla: OpcionesTabla<T>;
  busqueda: { placeholder: string };
  /** Filtros de la barra, deducidos de las filas de AHORA. */
  filtros?: (filas: T[]) => FiltroDef[];
  unidad: string;
  empty?: ReactNode;
  carga: {
    titulo: string;
    descripcion?: string;
    /** Los campos pueden depender de las filas: categorías ya usadas, etc. */
    campos: (filas: T[]) => Campo[];
    aFila: (valores: Record<string, string>) => T;
    /**
     * Guarda en la base. Si está, la fila no se agrega en memoria: se guarda,
     * se refresca la pantalla y aparece como cualquier otra, con su id.
     */
    persistir?: (
      valores: Record<string, string>,
    ) => Promise<{ ok: true } | { error: string }>;
  };
  /** Se renderiza arriba de la barra: StatStrip y demás. */
  encabezado?: (filas: T[]) => ReactNode;
  /** A dónde lleva el click en una fila. Null = la fila no tiene detalle. */
  rowHref?: (row: T) => string | null;
};

export function TablaConCarga<T>({
  inicial,
  columns,
  rowKey,
  opcionesTabla,
  busqueda,
  filtros,
  unidad,
  empty,
  carga,
  encabezado,
  rowHref,
}: TablaConCargaProps<T>) {
  const [nuevas, setNuevas] = useState<T[]>([]);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Lo recién cargado va primero: es lo que el Administrador acaba de escribir
  // y lo primero que va a querer verificar.
  const todas = [...nuevas, ...inicial];

  const params: ParamsTabla = Object.fromEntries(searchParams.entries());
  const { filas, total, pagina, porPagina, orden } = filtrarYPaginar(
    todas,
    params,
    opcionesTabla,
  );

  async function guardar(valores: Record<string, string>) {
    if (carga.persistir) {
      const r = await carga.persistir(valores);
      if ("error" in r) return r;
    } else {
      setNuevas((ns) => [carga.aFila(valores), ...ns]);
    }
    // Sin esto la fila nueva puede caer fuera del filtro activo o en la página
    // 3, y la carga parece no haber funcionado.
    if (searchParams.toString() !== "") router.replace(pathname);
    else router.refresh();
    return { ok: true } as const;
  }

  return (
    <div className="flex flex-col gap-6">
      {encabezado?.(todas)}

      <DataTableToolbar
        busqueda={busqueda}
        filtros={filtros?.(todas)}
        acciones={
          <FormularioCarga
            titulo={carga.titulo}
            descripcion={carga.descripcion}
            campos={carga.campos(todas)}
            onGuardar={guardar}
            className="hidden lg:inline-flex"
          />
        }
      />

      <DataTable
        columns={columns}
        rows={filas}
        rowKey={rowKey}
        orden={orden}
        rowHref={rowHref}
        empty={empty}
        pagination={
          <Pagination
            page={pagina}
            pageSize={porPagina}
            total={total}
            unidad={unidad}
          />
        }
      />
    </div>
  );
}
