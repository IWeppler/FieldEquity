import { RiWalletLine } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import { MoneyValue } from "@/components/primitives/money-value";
import { EmptyState } from "@/components/primitives/empty-state";
import { StatStrip, StatRow, Stat } from "@/components/primitives/stat-strip";
import { Button } from "@/components/primitives/button";
import { GASTOS } from "@/lib/fixtures";
import { filtrarYPaginar, opcionesDe } from "@/lib/tabla";
import { formatDate, formatUSD } from "@/lib/format";

type Gasto = (typeof GASTOS)[number];

const columns: Column<Gasto>[] = [
  {
    key: "descripcion",
    header: "Gasto",
    primary: true,
    cell: (g) => g.descripcion,
  },
  { key: "categoria", header: "Categoría", cell: (g) => g.categoria },
  { key: "fecha", header: "Fecha", cell: (g) => formatDate(g.fecha) },
  {
    key: "monto",
    header: "Monto",
    numeric: true,
    cell: (g) => <MoneyValue value={g.monto} className="font-semibold" />,
  },
];

export default async function GastosPage(
  props: PageProps<"/operaciones/gastos">,
) {
  const params = await props.searchParams;

  const { filas, total, pagina, porPagina } = filtrarYPaginar(GASTOS, params, {
    buscarEn: (g) => [g.descripcion, g.categoria],
    filtros: [{ key: "categoria", valor: (g) => g.categoria }],
  });

  const totalGastos = GASTOS.reduce((a, g) => a + g.monto, 0);

  return (
    <div className="flex flex-col gap-6">
      <StatStrip>
        <StatRow cols={2}>
          <Stat
            label="Gasto del ejercicio"
            value={formatUSD(totalGastos)}
            unit="5 categorías"
          />
          <Stat
            label="Mayor rubro"
            value={formatUSD(12_800)}
            unit="Personal · 41% del total"
          />
        </StatRow>
      </StatStrip>

      <div className="hidden justify-end lg:flex">
        <Button size="field">Cargar un gasto</Button>
      </div>

      <DataTable
        columns={columns}
        rows={filas}
        rowKey={(g, i) => `${g.fecha}-${i}`}
        toolbar={
          <DataTableToolbar
            busqueda={{ placeholder: "Buscar descripción o categoría" }}
            filtros={[
              {
                key: "categoria",
                label: "Categoría",
                opciones: opcionesDe(GASTOS, (g) => g.categoria),
              },
            ]}
          />
        }
        pagination={
          <Pagination
            page={pagina}
            pageSize={porPagina}
            total={total}
            unidad="gastos"
          />
        }
        empty={
          <EmptyState
            icon={RiWalletLine}
            title="No hay gastos que coincidan con la búsqueda"
            hint="Probá con otra descripción o limpiá los filtros."
          />
        }
      />
    </div>
  );
}
