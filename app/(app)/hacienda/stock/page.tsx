import { RiSeedlingLine } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import { EmptyState } from "@/components/primitives/empty-state";
import { StatStrip, StatRow, Stat } from "@/components/primitives/stat-strip";
import { STOCK } from "@/lib/fixtures";
import { filtrarYPaginar, opcionesDe } from "@/lib/tabla";
import { formatHead, formatKg } from "@/lib/format";

type Fila = (typeof STOCK)[number];

const columns: Column<Fila>[] = [
  {
    key: "categoria",
    header: "Categoría",
    primary: true,
    cell: (r) => r.categoria,
  },
  { key: "potrero", header: "Potrero", cell: (r) => r.potrero },
  {
    key: "cabezas",
    header: "Cabezas",
    numeric: true,
    cell: (r) => <span data-numeric>{formatHead(r.cabezas)}</span>,
  },
  {
    key: "peso",
    header: "Peso prom.",
    numeric: true,
    cell: (r) => <span data-numeric>{formatKg(r.pesoPromedio)}</span>,
  },
  {
    key: "kilos",
    header: "Kilos totales",
    numeric: true,
    cell: (r) => (
      <span data-numeric>
        {formatKg(r.cabezas * r.pesoPromedio, { unit: false, decimals: 0 })}
      </span>
    ),
  },
];

export default async function StockPage(props: PageProps<"/hacienda/stock">) {
  const params = await props.searchParams;

  const { filas, total, pagina, porPagina } = filtrarYPaginar(STOCK, params, {
    buscarEn: (r) => [r.categoria, r.potrero],
    filtros: [{ key: "potrero", valor: (r) => r.potrero }],
  });

  const cabezas = STOCK.reduce((a, r) => a + r.cabezas, 0);
  const kilos = STOCK.reduce((a, r) => a + r.cabezas * r.pesoPromedio, 0);

  return (
    <div className="flex flex-col gap-6">
      <StatStrip>
        <StatRow cols={2}>
          <Stat
            label="Existencia total"
            value={formatHead(cabezas)}
            unit="cabezas en 7 categorías"
          />
          <Stat
            label="Kilos en pie"
            value={formatKg(kilos, { unit: false, decimals: 0 })}
            unit="kg"
          />
        </StatRow>
      </StatStrip>

      <DataTable
        columns={columns}
        rows={filas}
        rowKey={(r) => r.categoria}
        toolbar={
          <DataTableToolbar
            busqueda={{ placeholder: "Buscar categoría o potrero" }}
            filtros={[
              {
                key: "potrero",
                label: "Potrero",
                opciones: opcionesDe(STOCK, (r) => r.potrero),
              },
            ]}
          />
        }
        pagination={
          <Pagination
            page={pagina}
            pageSize={porPagina}
            total={total}
            unidad="categorías"
          />
        }
        empty={
          <EmptyState
            icon={RiSeedlingLine}
            title="No hay categorías que coincidan con la búsqueda"
            hint="Probá con otro potrero o limpiá los filtros."
          />
        }
      />
    </div>
  );
}
