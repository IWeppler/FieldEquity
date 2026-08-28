import { RiSeedlingLine } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { EmptyState } from "@/components/primitives/empty-state";
import { StatStrip, StatRow, Stat } from "@/components/primitives/stat-strip";
import {
  fechaDelUltimoConteo,
  traerStock,
  type FilaStock,
} from "@/lib/datos/hacienda";
import { filtrarYPaginar, opcionesDe } from "@/lib/tabla";
import { formatDate, formatHead, formatKg } from "@/lib/format";

type Fila = FilaStock;

const kilosDe = (r: Fila) => r.cabezas * r.pesoPromedio;

const columns: Column<Fila>[] = [
  {
    key: "categoria",
    header: "Categoría",
    primary: true,
    sortable: true,
    cell: (r) => r.categoria,
  },
  { key: "potrero", header: "Potrero", sortable: true, cell: (r) => r.potrero },
  {
    key: "cabezas",
    header: "Cabezas",
    numeric: true,
    sortable: true,
    cell: (r) => <span data-numeric>{formatHead(r.cabezas)}</span>,
  },
  {
    key: "peso",
    header: "Peso prom.",
    numeric: true,
    sortable: true,
    cell: (r) => <span data-numeric>{formatKg(r.pesoPromedio)}</span>,
  },
  {
    key: "kilos",
    header: "Kilos totales",
    numeric: true,
    sortable: true,
    cell: (r) => (
      <span data-numeric>
        {formatKg(kilosDe(r), { unit: false, decimals: 0 })}
      </span>
    ),
  },
];

export default async function StockPage(props: PageProps<"/hacienda/stock">) {
  const params = await props.searchParams;

  // El stock es el último CONTEO cargado, no la suma de movimientos: los
  // movimientos dicen qué pasó, el conteo dice qué hay.
  const [STOCK, fechaConteo] = await Promise.all([
    traerStock(),
    fechaDelUltimoConteo(),
  ]);

  // Sin paginar: son siete categorías, cortarlas en páginas esconde la mitad
  // del rodeo. Se ordena desde las cabeceras, con el orden en la URL.
  const { filas, orden } = filtrarYPaginar(STOCK, params, {
    buscarEn: (r) => [r.categoria, r.potrero],
    filtros: [{ key: "potrero", valor: (r) => r.potrero }],
    ordenables: {
      categoria: (r) => r.categoria,
      potrero: (r) => r.potrero,
      cabezas: (r) => r.cabezas,
      peso: (r) => r.pesoPromedio,
      kilos: kilosDe,
    },
    paginar: false,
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
            unit={`cabezas en ${STOCK.length} categorías${fechaConteo ? ` · conteo del ${formatDate(fechaConteo)}` : ""}`}
          />
          <Stat
            label="Kilos en pie"
            value={formatKg(kilos, { unit: false, decimals: 0 })}
            unit="kg"
          />
        </StatRow>
      </StatStrip>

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

      <DataTable
        columns={columns}
        rows={filas}
        rowKey={(r) => r.categoria}
        orden={orden}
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
