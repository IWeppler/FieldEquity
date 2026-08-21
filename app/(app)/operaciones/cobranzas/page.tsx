import { RiWalletLine } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import { MoneyValue } from "@/components/primitives/money-value";
import { EmptyState } from "@/components/primitives/empty-state";
import { StatStrip, StatRow, Stat } from "@/components/primitives/stat-strip";
import { COBRANZAS } from "@/lib/fixtures";
import { filtrarYPaginar, opcionesDe } from "@/lib/tabla";
import { formatOverdue, formatUSD } from "@/lib/format";

type Cobranza = (typeof COBRANZAS)[number];

const columns: Column<Cobranza>[] = [
  { key: "venta", header: "Venta", primary: true, cell: (c) => c.venta },
  { key: "comprador", header: "Comprador", cell: (c) => c.comprador },
  {
    key: "total",
    header: "Total",
    numeric: true,
    cell: (c) => <MoneyValue value={c.total} />,
  },
  {
    key: "saldo",
    header: "Saldo",
    numeric: true,
    cell: (c) => (
      <MoneyValue
        value={c.total - c.cobrado}
        tone={c.total - c.cobrado > 0 ? "debt" : "muted"}
        className="font-semibold"
      />
    ),
  },
  {
    key: "estado",
    header: "Estado",
    fullWidth: true,
    cell: (c) =>
      c.diasVencida > 0 ? (
        <span className="bg-debt text-debt-foreground text-body-sm inline-block rounded-sm px-3 py-1.5 font-medium">
          {formatOverdue(c.diasVencida)}
        </span>
      ) : (
        <span className="bg-success text-success-foreground text-body-sm inline-block rounded-sm px-3 py-1.5 font-medium">
          Cobrada
        </span>
      ),
  },
];

export default async function CobranzasPage(
  props: PageProps<"/operaciones/cobranzas">,
) {
  const params = await props.searchParams;

  const { filas, total, pagina, porPagina } = filtrarYPaginar(
    COBRANZAS,
    params,
    {
      buscarEn: (c) => [c.comprador, c.venta],
      filtros: [
        { key: "comprador", valor: (c) => c.comprador },
        {
          key: "estado",
          valor: (c) => (c.diasVencida > 0 ? "vencida" : "cobrada"),
        },
      ],
    },
  );

  const saldo = COBRANZAS.reduce((a, c) => a + (c.total - c.cobrado), 0);
  const vencido = COBRANZAS.filter((c) => c.diasVencida > 0).reduce(
    (a, c) => a + (c.total - c.cobrado),
    0,
  );

  return (
    <div className="flex flex-col gap-6">
      <StatStrip>
        <StatRow cols={2}>
          <Stat label="Saldo por cobrar" value={formatUSD(saldo)} unit="4 ventas" />
          <Stat
            tone="debt"
            label="Vencido"
            value={formatUSD(vencido)}
            unit="2 ventas fuera de plazo"
          />
        </StatRow>
      </StatStrip>

      <DataTable
        columns={columns}
        rows={filas}
        rowKey={(c) => c.venta}
        toolbar={
          <DataTableToolbar
            busqueda={{ placeholder: "Buscar comprador o venta" }}
            filtros={[
              {
                key: "comprador",
                label: "Comprador",
                opciones: opcionesDe(COBRANZAS, (c) => c.comprador),
              },
              {
                key: "estado",
                label: "Estado",
                opciones: [
                  { value: "vencida", label: "Vencida" },
                  { value: "cobrada", label: "Cobrada" },
                ],
              },
            ]}
          />
        }
        pagination={
          <Pagination
            page={pagina}
            pageSize={porPagina}
            total={total}
            unidad="cobranzas"
          />
        }
        empty={
          <EmptyState
            icon={RiWalletLine}
            title="No hay cobranzas que coincidan con la búsqueda"
            hint="Probá con otro comprador o limpiá los filtros."
          />
        }
      />
    </div>
  );
}
