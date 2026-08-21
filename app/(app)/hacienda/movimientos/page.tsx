import { RiSeedlingLine } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import { EmptyState } from "@/components/primitives/empty-state";
import { Button } from "@/components/primitives/button";
import { MOVIMIENTOS } from "@/lib/fixtures";
import { filtrarYPaginar, opcionesDe } from "@/lib/tabla";
import { formatDate, formatHead } from "@/lib/format";

type Fila = (typeof MOVIMIENTOS)[number];

const columns: Column<Fila>[] = [
  {
    key: "tipo",
    header: "Movimiento",
    primary: true,
    cell: (r) => `${r.tipo} · ${r.categoria}`,
  },
  { key: "fecha", header: "Fecha", cell: (r) => formatDate(r.fecha) },
  { key: "potrero", header: "Potrero", cell: (r) => r.potrero },
  {
    key: "cantidad",
    header: "Cantidad",
    numeric: true,
    cell: (r) => (
      <span
        data-numeric
        className={r.cantidad < 0 ? "text-danger-foreground" : undefined}
      >
        {r.cantidad > 0 ? "+" : ""}
        {formatHead(r.cantidad)}
      </span>
    ),
  },
];

export default async function MovimientosPage(
  props: PageProps<"/hacienda/movimientos">,
) {
  const params = await props.searchParams;

  const { filas, total, pagina, porPagina } = filtrarYPaginar(
    MOVIMIENTOS,
    params,
    {
      buscarEn: (r) => [r.tipo, r.categoria, r.potrero],
      filtros: [
        { key: "tipo", valor: (r) => r.tipo },
        { key: "categoria", valor: (r) => r.categoria },
      ],
    },
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="hidden justify-end lg:flex">
        <Button size="field">Cargar un movimiento</Button>
      </div>

      <DataTable
        columns={columns}
        rows={filas}
        rowKey={(r, i) => `${r.fecha}-${i}`}
        toolbar={
          <DataTableToolbar
            busqueda={{ placeholder: "Buscar tipo, categoría o potrero" }}
            filtros={[
              {
                key: "tipo",
                label: "Tipo",
                opciones: opcionesDe(MOVIMIENTOS, (r) => r.tipo),
              },
              {
                key: "categoria",
                label: "Categoría",
                opciones: opcionesDe(MOVIMIENTOS, (r) => r.categoria),
              },
            ]}
          />
        }
        pagination={
          <Pagination
            page={pagina}
            pageSize={porPagina}
            total={total}
            unidad="movimientos"
          />
        }
        empty={
          <EmptyState
            icon={RiSeedlingLine}
            title="No hay movimientos que coincidan con la búsqueda"
            hint="Probá con otro potrero o limpiá los filtros."
          />
        }
      />
    </div>
  );
}
