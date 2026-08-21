import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import { MoneyValue } from "@/components/primitives/money-value";
import { EmptyState } from "@/components/primitives/empty-state";
import { Button } from "@/components/primitives/button";
import { VENTAS } from "@/lib/fixtures";
import { filtrarYPaginar, opcionesDe } from "@/lib/tabla";
import { formatDate, formatHead, formatKg, formatPricePerKg } from "@/lib/format";
import { RiFileList3Line } from "@remixicon/react";

type Venta = (typeof VENTAS)[number];

const columns: Column<Venta>[] = [
  {
    key: "categoria",
    header: "Venta",
    primary: true,
    cell: (v) => `${v.categoria} · ${formatDate(v.fecha)}`,
  },
  { key: "comprador", header: "Comprador", cell: (v) => v.comprador },
  {
    key: "cabezas",
    header: "Cabezas",
    numeric: true,
    cell: (v) => <span data-numeric>{formatHead(v.cabezas)}</span>,
  },
  {
    key: "kilos",
    header: "Kilos",
    numeric: true,
    cell: (v) => (
      <span data-numeric>{formatKg(v.kilos, { unit: false, decimals: 0 })}</span>
    ),
  },
  {
    key: "precio",
    header: "Precio",
    numeric: true,
    cell: (v) => <span data-numeric>{formatPricePerKg(v.precioPorKg)}</span>,
  },
  {
    key: "total",
    header: "Total",
    numeric: true,
    cell: (v) => <MoneyValue value={v.total} className="font-semibold" />,
  },
];

export default async function VentasPage(
  props: PageProps<"/operaciones/ventas">,
) {
  const params = await props.searchParams;

  const { filas, total, pagina, porPagina } = filtrarYPaginar(VENTAS, params, {
    buscarEn: (v) => [v.comprador, v.categoria],
    filtros: [
      { key: "categoria", valor: (v) => v.categoria },
      { key: "comprador", valor: (v) => v.comprador },
    ],
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="hidden justify-end lg:flex">
        <Button size="field">Cargar una venta</Button>
      </div>

      <DataTable
        columns={columns}
        rows={filas}
        rowKey={(v) => `${v.fecha}-${v.categoria}`}
        toolbar={
          <DataTableToolbar
            busqueda={{ placeholder: "Buscar comprador o categoría" }}
            filtros={[
              {
                key: "categoria",
                label: "Categoría",
                opciones: opcionesDe(VENTAS, (v) => v.categoria),
              },
              {
                key: "comprador",
                label: "Comprador",
                opciones: opcionesDe(VENTAS, (v) => v.comprador),
              },
            ]}
          />
        }
        pagination={
          <Pagination
            page={pagina}
            pageSize={porPagina}
            total={total}
            unidad="ventas"
          />
        }
        empty={
          <EmptyState
            icon={RiFileList3Line}
            title="No hay ventas que coincidan con la búsqueda"
            hint="Probá con otro comprador o limpiá los filtros."
          />
        }
      />
    </div>
  );
}
