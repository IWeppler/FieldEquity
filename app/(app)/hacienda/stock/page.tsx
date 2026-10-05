import Link from "next/link";
import { RiSeedlingLine } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { Stat } from "@/components/primitives/stat-strip";
import { traerStockHoy, type FilaStockHoy } from "@/lib/datos/hacienda";
import { ModalConteo } from "@/components/hacienda/modal-conteo";
import { Reconciliacion } from "@/components/hacienda/reconciliacion";
import { traerCategorias, traerPotreros } from "@/lib/datos/catalogos";
import { fechasDeConteo, reconciliar } from "@/lib/datos/existencias";
import { puedeEscribir, sesionActual } from "@/lib/supabase/servidor";
import { filtrarYPaginar } from "@/lib/tabla";
import { formatDate, formatHead, formatKg } from "@/lib/format";

/**
 * Stock: qué hay hoy y los conteos que lo respaldan.
 *
 * Hoy = último conteo + lo que pasó después. Una compra o una venta cargada en
 * Operaciones mueve el stock sola; un nacimiento o una muerte, desde
 * Movimientos. Cuando se vuelve a contar, el conteo nuevo es la base y la
 * diferencia contra lo esperado se ve abajo, en Conteos.
 */

type Fila = FilaStockHoy;

const CARD = "border-border rounded-lg border";

const conSigno = (n: number) =>
  n === 0 ? "—" : `${n > 0 ? "+" : "−"}${formatHead(Math.abs(n))}`;

const columns: Column<Fila>[] = [
  {
    key: "categoria",
    header: "Categoría",
    primary: true,
    sortable: true,
    cell: (r) => r.categoria,
  },
  {
    key: "contado",
    header: "Contado",
    numeric: true,
    sortable: true,
    ayuda: "Cabezas del último conteo cargado.",
    cell: (r) => <span data-numeric>{formatHead(r.contado)}</span>,
  },
  {
    key: "compras",
    header: "Compras",
    numeric: true,
    ayuda: "Compradas después del conteo, cargadas en Operaciones › Compras y ventas.",
    cell: (r) => (
      <span data-numeric className="text-text-secondary">
        {conSigno(r.compras)}
      </span>
    ),
  },
  {
    key: "ventas",
    header: "Ventas",
    numeric: true,
    ayuda: "Vendidas después del conteo, cargadas en Operaciones › Compras y ventas.",
    cell: (r) => (
      <span data-numeric className="text-text-secondary">
        {conSigno(r.ventas)}
      </span>
    ),
  },
  {
    key: "otros",
    header: "Otros",
    numeric: true,
    ayuda: "Nacimientos, muertes y ajustes cargados en Movimientos después del conteo.",
    cell: (r) => (
      <span data-numeric className="text-text-secondary">
        {conSigno(r.otros)}
      </span>
    ),
  },
  {
    key: "hoy",
    header: "Hoy",
    numeric: true,
    sortable: true,
    ayuda: "Contado más compras, menos ventas, más lo demás.",
    cell: (r) => (
      <span data-numeric className="font-semibold">
        {formatHead(r.hoy)}
      </span>
    ),
  },
  {
    key: "kilos",
    header: "Kilos hoy",
    numeric: true,
    sortable: true,
    ayuda:
      "Cabezas de hoy por el peso promedio. Si en el conteo no se pesó, se usa el peso de referencia de la categoría (Ajustes › Peso de referencia): es una estimación, marcada con *.",
    cell: (r) => (
      <span data-numeric title={r.pesoDeReferencia ? `Estimado a ${formatHead(r.pesoPromedio)} kg por cabeza` : undefined}>
        {formatKg(Math.max(r.hoy, 0) * r.pesoPromedio, { unit: false, decimals: 0 })}
        {r.pesoDeReferencia && <span className="text-text-muted">*</span>}
      </span>
    ),
  },
];

export default async function StockPage(props: PageProps<"/hacienda/stock">) {
  const params = await props.searchParams;

  const [{ fechaConteo, filas: STOCK }, categorias, potreros, fechas, { rol }] =
    await Promise.all([
      traerStockHoy(),
      traerCategorias(),
      traerPotreros(),
      fechasDeConteo(),
      sesionActual(),
    ]);

  const elegida =
    (Array.isArray(params.fecha) ? params.fecha[0] : params.fecha) ??
    fechas[0]?.fecha;
  const reconciliacion = elegida ? await reconciliar(elegida) : null;
  const hoy = new Date().toISOString().slice(0, 10);

  // Sin paginar: son siete categorías, cortarlas en páginas esconde la mitad
  // del ganado. Se ordena desde las cabeceras, con el orden en la URL.
  const { filas, orden } = filtrarYPaginar(STOCK, params, {
    ordenables: {
      categoria: (r) => r.categoria,
      contado: (r) => r.contado,
      hoy: (r) => r.hoy,
      kilos: (r) => r.hoy * r.pesoPromedio,
    },
    paginar: false,
  });

  const contado = STOCK.reduce((a, r) => a + r.contado, 0);
  const cabezas = STOCK.reduce((a, r) => a + r.hoy, 0);
  const kilos = STOCK.reduce((a, r) => a + Math.max(r.hoy, 0) * r.pesoPromedio, 0);
  const movidas = cabezas - contado;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-h2 text-text-primary">Hoy</h2>
          {puedeEscribir(rol) && (
            <ModalConteo
              categorias={categorias}
              potreros={potreros}
              fechaSugerida={hoy}
            />
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat
            className={CARD}
            label="Cabezas hoy"
            value={formatHead(cabezas)}
            unit={`en ${STOCK.length} categorías`}
            ayuda="El último conteo más las compras, ventas, nacimientos y muertes cargados después."
          />
          <Stat
            className={CARD}
            label="Kilos en pie"
            value={formatKg(kilos, { unit: false, decimals: 0 })}
            unit={
              STOCK.some((r) => r.pesoDeReferencia)
                ? "kg · estimados con peso de referencia"
                : "kg"
            }
            ayuda="Cabezas por peso. En los conteos cargados no se pesó ninguna categoría, así que se usa el peso de referencia de cada una (vaca 430 kg, ternero 175 kg…), el mismo que usa Producción. Cargar el peso en el próximo conteo lo vuelve un dato real."
          />
          <Stat
            className={CARD}
            label="Desde el último conteo"
            value={conSigno(movidas)}
            unit={
              fechaConteo
                ? `Contadas ${formatHead(contado)} el ${formatDate(fechaConteo)}`
                : "Sin conteos cargados"
            }
            ayuda="Cuántas cabezas cambiaron desde el último conteo por lo que se cargó después. Si pasó mucho tiempo, conviene volver a contar."
          />
        </div>

        <DataTable
          columns={columns}
          rows={filas}
          rowKey={(r) => r.categoria}
          orden={orden}
          empty={
            <EmptyState
              icon={RiSeedlingLine}
              title="Cargá el primer conteo de hacienda"
              hint="Sin un conteo no hay de dónde partir: las compras y ventas se suman y restan a partir de él."
            />
          }
        />
        <p className="text-caption text-text-muted">
          Para que el stock se mueva solo, las compras y ventas se cargan en{" "}
          <Link href="/operaciones/ventas" className="text-accent-text">
            Operaciones › Compras y ventas
          </Link>
          ; los nacimientos y muertes, en{" "}
          <Link href="/hacienda/movimientos" className="text-accent-text">
            Movimientos
          </Link>
          .
        </p>
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-1">Conteos</h2>
        <p className="text-body-sm text-text-secondary mb-4">
          Lo que se contó contra lo que dicen los movimientos. En una planilla
          esto no puede diferir —- el stock ES la suma de movimientos —- y por
          eso nadie ve las cabezas que se pierden en el camino.
        </p>

        {fechas.length > 1 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {fechas.map((f) => (
              <a
                key={f.fecha}
                href={`?fecha=${f.fecha}`}
                className={
                  f.fecha === elegida
                    ? "border-accent-text text-body-sm text-text-primary rounded-md border px-3 py-1.5 font-medium"
                    : "border-border text-body-sm text-text-secondary hover:border-border-strong rounded-md border px-3 py-1.5"
                }
              >
                {formatDate(f.fecha)} · {formatHead(f.cabezas)}
              </a>
            ))}
          </div>
        )}

        {reconciliacion ? (
          <Reconciliacion datos={reconciliacion} />
        ) : (
          <p className="text-body-sm text-text-secondary">
            Todavía no hay ningún conteo cargado. Sin un punto de partida, los
            movimientos no alcanzan para saber cuántas cabezas hay.
          </p>
        )}
      </section>
    </div>
  );
}
