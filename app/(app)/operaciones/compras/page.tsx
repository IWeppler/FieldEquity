import { RiTruckLine } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import { MoneyValue } from "@/components/primitives/money-value";
import { EmptyState } from "@/components/primitives/empty-state";
import { Button } from "@/components/primitives/button";
import { COMPRAS } from "@/lib/fixtures";
import { filtrarYPaginar, opcionesDe } from "@/lib/tabla";
import { formatDate, formatHead, formatKg, formatPricePerKg } from "@/lib/format";

type Compra = (typeof COMPRAS)[number];

const columns: Column<Compra>[] = [
  {
    key: "categoria",
    header: "Compra",
    primary: true,
    cell: (c) => `${c.categoria} · ${formatDate(c.fecha)}`,
  },
  { key: "vendedor", header: "Vendedor", cell: (c) => c.vendedor },
  {
    key: "cabezas",
    header: "Cabezas",
    numeric: true,
    cell: (c) => <span data-numeric>{formatHead(c.cabezas)}</span>,
  },
  {
    key: "kilos",
    header: "Kilos",
    numeric: true,
    cell: (c) => (
      <span data-numeric>{formatKg(c.kilos, { unit: false, decimals: 0 })}</span>
    ),
  },
  {
    key: "precio",
    header: "Precio",
    numeric: true,
    cell: (c) => <span data-numeric>{formatPricePerKg(c.precioPorKg)}</span>,
  },
  {
    key: "total",
    header: "Total",
    numeric: true,
    cell: (c) => <MoneyValue value={c.total} className="font-semibold" />,
  },
];

export default async function ComprasPage(
  props: PageProps<"/operaciones/compras">,
) {
  const params = await props.searchParams;

  const { filas, total, pagina, porPagina } = filtrarYPaginar(COMPRAS, params, {
    buscarEn: (c) => [c.vendedor, c.categoria],
    filtros: [{ key: "categoria", valor: (c) => c.categoria }],
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="hidden justify-end lg:flex">
        <Button size="field">Cargar una compra</Button>
      </div>

      <DataTable
        columns={columns}
        rows={filas}
        rowKey={(c) => `${c.fecha}-${c.categoria}`}
        toolbar={
          <DataTableToolbar
            busqueda={{ placeholder: "Buscar vendedor o categoría" }}
            filtros={[
              {
                key: "categoria",
                label: "Categoría",
                opciones: opcionesDe(COMPRAS, (c) => c.categoria),
              },
            ]}
          />
        }
        pagination={
          <Pagination
            page={pagina}
            pageSize={porPagina}
            total={total}
            unidad="compras"
          />
        }
        empty={
          <EmptyState
            icon={RiTruckLine}
            title="No hay compras que coincidan con la búsqueda"
            hint="Probá con otro vendedor o limpiá los filtros."
          />
        }
      />
    </div>
  );
}
