import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import { StatStrip, StatRow, Stat } from "@/components/primitives/stat-strip";
import { PRENEZ, DESTETE } from "@/lib/fixtures";
import { filtrarYPaginar } from "@/lib/tabla";
import { formatDate, formatHead, formatKg, formatPercent } from "@/lib/format";

type Prenez = (typeof PRENEZ)[number];
type Destete = (typeof DESTETE)[number];

const prenezCols: Column<Prenez>[] = [
  { key: "lote", header: "Lote", primary: true, cell: (r) => r.lote },
  { key: "fecha", header: "Tacto", cell: (r) => formatDate(r.fecha) },
  {
    key: "diag",
    header: "Diagnosticadas",
    numeric: true,
    cell: (r) => <span data-numeric>{formatHead(r.diagnosticadas)}</span>,
  },
  {
    key: "pren",
    header: "Preñadas",
    numeric: true,
    cell: (r) => <span data-numeric>{formatHead(r.prenadas)}</span>,
  },
  {
    key: "pct",
    header: "%",
    numeric: true,
    cell: (r) => (
      <span data-numeric className="text-accent-text font-semibold">
        {formatPercent(r.prenadas / r.diagnosticadas)}
      </span>
    ),
  },
];

const desteteCols: Column<Destete>[] = [
  { key: "lote", header: "Lote", primary: true, cell: (r) => r.lote },
  { key: "fecha", header: "Fecha", cell: (r) => formatDate(r.fecha) },
  {
    key: "terneros",
    header: "Terneros",
    numeric: true,
    cell: (r) => <span data-numeric>{formatHead(r.terneros)}</span>,
  },
  {
    key: "peso",
    header: "Peso prom.",
    numeric: true,
    cell: (r) => <span data-numeric>{formatKg(r.pesoPromedio)}</span>,
  },
];

export default async function ProduccionPage(
  props: PageProps<"/hacienda/produccion">,
) {
  const params = await props.searchParams;

  // Dos tablas en la misma pantalla: cada una con su parámetro de página y de
  // búsqueda, para que paginar preñez no mueva destete.
  const prenez = filtrarYPaginar(PRENEZ, params, {
    buscarEn: (r) => [r.lote],
    claveBusqueda: "q_prenez",
    clavePagina: "p_prenez",
  });
  const destete = filtrarYPaginar(DESTETE, params, {
    buscarEn: (r) => [r.lote],
    claveBusqueda: "q_destete",
    clavePagina: "p_destete",
  });

  const diag = PRENEZ.reduce((a, r) => a + r.diagnosticadas, 0);
  const pren = PRENEZ.reduce((a, r) => a + r.prenadas, 0);
  const terneros = DESTETE.reduce((a, r) => a + r.terneros, 0);
  const kilosDestete =
    DESTETE.reduce((a, r) => a + r.terneros * r.pesoPromedio, 0) / terneros;

  return (
    <div className="flex flex-col gap-8">
      <StatStrip>
        <StatRow cols={2}>
          <Stat
            label="Preñez del servicio"
            value={formatPercent(pren / diag)}
            unit={`${formatHead(pren)} de ${formatHead(diag)} diagnosticadas`}
          />
          <Stat
            label="Kilos destetados"
            value={formatKg(kilosDestete, { unit: false, decimals: 1 })}
            unit={`kg promedio · ${formatHead(terneros)} terneros`}
          />
        </StatRow>
      </StatStrip>

      <section>
        <h2 className="text-h2 text-text-primary mb-3">Preñez</h2>
        <DataTable
          columns={prenezCols}
          rows={prenez.filas}
          rowKey={(r) => r.lote}
          toolbar={
            <DataTableToolbar
              busqueda={{ key: "q_prenez", placeholder: "Buscar lote" }}
              paginaParam="p_prenez"
            />
          }
          pagination={
            <Pagination
              page={prenez.pagina}
              pageSize={prenez.porPagina}
              total={prenez.total}
              paramName="p_prenez"
              unidad="lotes"
            />
          }
        />
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-3">Destete</h2>
        <DataTable
          columns={desteteCols}
          rows={destete.filas}
          rowKey={(r) => r.lote}
          toolbar={
            <DataTableToolbar
              busqueda={{ key: "q_destete", placeholder: "Buscar lote" }}
              paginaParam="p_destete"
            />
          }
          pagination={
            <Pagination
              page={destete.pagina}
              pageSize={destete.porPagina}
              total={destete.total}
              paramName="p_destete"
              unidad="lotes"
            />
          }
        />
      </section>
    </div>
  );
}
