import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { RiWalletLine } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import { MoneyValue } from "@/components/primitives/money-value";
import { EmptyState } from "@/components/primitives/empty-state";
import { StatStrip, StatRow, Stat } from "@/components/primitives/stat-strip";
import { traerCobranzas, type FilaCobranza } from "@/lib/datos/operaciones";
import { AgingCobranzas } from "@/components/operaciones/aging-cobranzas";
import { riesgoDeCobranza } from "@/lib/inversor";
import { filtrarYPaginar, opcionesDe } from "@/lib/tabla";
import { formatOverdue } from "@/lib/format";
import { monedaActual } from "@/lib/moneda-servidor";

type Cobranza = FilaCobranza;

const columns: Column<Cobranza>[] = [
  {
    key: "venta",
    header: "Venta",
    sortable: true,
    primary: true,
    cell: (c) => c.venta,
  },
  {
    key: "comprador",
    header: "Comprador",
    sortable: true,
    cell: (c) => c.comprador,
  },
  {
    key: "total",
    header: "Total",
    numeric: true,
    sortable: true,
    cell: (c) => <MoneyValue value={c.total} />,
  },
  {
    key: "saldo",
    header: "Saldo",
    numeric: true,
    sortable: true,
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
    sortable: true,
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
  const { elegido } = await ejercicioActual(params.ejercicio);
  const rango = rangoDe(elegido);
  const COBRANZAS = await traerCobranzas(rango);
  const { dinero } = await monedaActual();

  const { filas, total, pagina, porPagina, orden } = filtrarYPaginar(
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
      ordenables: {
        venta: (c) => c.venta,
        comprador: (c) => c.comprador,
        total: (c) => c.total,
        saldo: (c) => c.total - c.cobrado,
        // Por días vencidos, no por el texto del chip: lo que importa es qué
        // tan atrasada está, y "Cobrada" ordena como cero días.
        estado: (c) => c.diasVencida,
      },
    },
  );

  const saldo = COBRANZAS.reduce((a, c) => a + (c.total - c.cobrado), 0);
  const abiertas = COBRANZAS.filter((c) => c.total - c.cobrado > 0).length;
  const vencidas = COBRANZAS.filter((c) => c.diasVencida > 0).length;
  const vencido = COBRANZAS.filter((c) => c.diasVencida > 0).reduce(
    (a, c) => a + (c.total - c.cobrado),
    0,
  );

  return (
    <div className="flex flex-col gap-6">
      <StatStrip>
        <StatRow cols={2}>
          <Stat
            label="Saldo por cobrar"
            value={dinero(saldo)}
            unit={`${abiertas} de ${COBRANZAS.length} ventas sin cobrar del todo`}
          />
          <Stat
            tone="debt"
            label="Vencido"
            value={dinero(vencido)}
            unit={`${vencidas} ${vencidas === 1 ? "venta" : "ventas"} fuera de plazo`}
          />
        </StatRow>
      </StatStrip>

      {/* El total vencido no dice si el problema es un cliente o el sistema.
          Los dos cortes —- antigüedad y comprador —- sí. */}
      <AgingCobranzas riesgo={riesgoDeCobranza(COBRANZAS)} dinero={dinero} />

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

      <DataTable
        columns={columns}
        rows={filas}
        rowKey={(c) => c.venta}
        orden={orden}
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
