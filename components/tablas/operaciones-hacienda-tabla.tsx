"use client";

import { RiExchangeLine } from "@remixicon/react";

import { TablaConCarga } from "@/components/carga/tabla-con-carga";
import { useMoneda } from "@/components/moneda/moneda-provider";
import { type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { MoneyValue } from "@/components/primitives/money-value";
import { StatRow, Stat } from "@/components/primitives/stat-strip";
import { guardarOperacion } from "@/app/(app)/operaciones/acciones";
import type { FilaOperacionHacienda } from "@/lib/datos/operaciones";
import { opcionesDe } from "@/lib/tabla";
import { formatDate, formatHead, formatKg } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Compras y ventas de hacienda en una sola tabla.
 *
 * Cada fila es plata y animales a la vez: una venta resta cabezas del stock y
 * una compra las suma, sin cargar nada más. Por eso la columna de cabezas va
 * con signo: se lee como el libro del rodeo, no como dos listas.
 */

type Fila = FilaOperacionHacienda;

const CARD = "border-border rounded-lg border";

function Chip({ tipo }: { tipo: Fila["tipo"] }) {
  return (
    <span
      className={cn(
        "text-caption mr-2 inline-block rounded-sm px-1.5 py-0.5 font-medium",
        tipo === "venta"
          ? "bg-accent-tint text-accent-text"
          : "bg-info text-info-foreground",
      )}
    >
      {tipo === "venta" ? "Venta" : "Compra"}
    </span>
  );
}

const columns: Column<Fila>[] = [
  {
    key: "operacion",
    header: "Operación",
    primary: true,
    sortable: true,
    ayuda:
      "Categoría y fecha de la operación (la del remate). Tocá una venta para ver la liquidación, el desglose y las cuotas.",
    cell: (r) => (
      <span>
        <Chip tipo={r.tipo} />
        {r.categoria} · {formatDate(r.fecha)}
      </span>
    ),
  },
  {
    key: "contraparte",
    header: "Comprador / vendedor",
    sortable: true,
    ayuda:
      "Quién compró (en una venta) o a quién se le compró (en una compra). La consignataria que remató se ve en el detalle.",
    cell: (r) => r.contraparte,
  },
  {
    key: "cabezas",
    header: "Cabezas",
    numeric: true,
    sortable: true,
    ayuda: "Con signo: una venta resta cabezas del stock y una compra suma.",
    cell: (r) => (
      <span
        data-numeric
        className={r.tipo === "venta" ? "text-danger-foreground" : "text-accent-text"}
      >
        {r.tipo === "venta" ? "−" : "+"}
        {formatHead(r.cabezas)}
      </span>
    ),
  },
  {
    key: "kilos",
    header: "Kilos",
    numeric: true,
    sortable: true,
    cell: (r) => (
      <span data-numeric>
        {r.kilos ? formatKg(r.kilos, { unit: false, decimals: 0 }) : "—"}
      </span>
    ),
  },
  {
    key: "precio",
    header: "Precio",
    numeric: true,
    sortable: true,
    cell: (r) => <MoneyValue value={r.precioPorKg} porKg />,
  },
  {
    key: "total",
    header: "Bruto",
    numeric: true,
    sortable: true,
    ayuda:
      "Kilos por precio, antes de comisión, IVA y retenciones. Lo que se cobra está en el detalle de cada venta.",
    cell: (r) => <MoneyValue value={r.total} className="font-semibold" />,
  },
  {
    key: "comprobante",
    header: "Comprobante",
    sortable: true,
    ayuda:
      "Número de la liquidación. “Sin papel” quiere decir que sale solo de la planilla y no se puede verificar.",
    cell: (r) =>
      r.comprobante === "—" ? (
        <span className="text-text-muted">Sin papel</span>
      ) : (
        <span className="tabular-nums">{r.comprobante}</span>
      ),
  },
];

const hoy = () => new Date().toISOString().slice(0, 10);

export function OperacionesHaciendaTabla({
  inicial,
  categorias,
  contrapartes,
}: {
  inicial: readonly Fila[];
  categorias: readonly string[];
  /** Compradores y vendedores que ya existen, para sugerir al cargar. */
  contrapartes: readonly string[];
}) {
  const { moneda } = useMoneda();
  const simbolo = moneda === "ARS" ? "$" : "USD";

  return (
    <TablaConCarga
      inicial={inicial}
      columns={columns}
      rowKey={(r) => `${r.tipo}-${r.id}`}
      rowHref={(r) => r.href}
      unidad="operaciones"
      busqueda={{ placeholder: "Buscar comprador, vendedor, categoría o comprobante" }}
      encabezado={(filas) => {
        const v = filas.filter((f) => f.tipo === "venta");
        const c = filas.filter((f) => f.tipo === "compra");
        const cab = (xs: Fila[]) => xs.reduce((a, x) => a + x.cabezas, 0);
        const kg = (xs: Fila[]) => xs.reduce((a, x) => a + x.kilos, 0);
        const usd = (xs: Fila[]) => xs.reduce((a, x) => a + x.total, 0);
        return (
          <StatRow cols={3} className="gap-3 divide-x-0 divide-y-0">
            <Stat
              className={CARD}
              label="Vendido"
              value={<MoneyValue value={usd(v)} />}
              unit={`${formatHead(cab(v))} cabezas · ${formatKg(kg(v), { unit: false, decimals: 0 })} kg`}
              ayuda="Bruto de las ventas del período elegido, antes de comisión e IVA."
            />
            <Stat
              className={CARD}
              label="Comprado"
              value={<MoneyValue value={usd(c)} />}
              unit={`${formatHead(cab(c))} cabezas · ${formatKg(kg(c), { unit: false, decimals: 0 })} kg`}
            />
            <Stat
              className={CARD}
              label="Movimiento neto del rodeo"
              value={`${cab(c) - cab(v) >= 0 ? "+" : "−"}${formatHead(Math.abs(cab(c) - cab(v)))} cab`}
              unit="Compradas menos vendidas"
              ayuda="Cuántas cabezas entraron o salieron del campo por compras y ventas. El stock de Hacienda las descuenta solo del último conteo."
            />
          </StatRow>
        );
      }}
      opcionesTabla={{
        buscarEn: (r) => [r.contraparte, r.categoria, r.comprobante],
        filtros: [
          { key: "tipo", valor: (r) => r.tipo },
          { key: "categoria", valor: (r) => r.categoria },
          { key: "papel", valor: (r) => (r.comprobante === "—" ? "sin" : "con") },
        ],
        ordenables: {
          operacion: (r) => r.fecha,
          contraparte: (r) => r.contraparte,
          cabezas: (r) => (r.tipo === "venta" ? -r.cabezas : r.cabezas),
          kilos: (r) => r.kilos,
          precio: (r) => r.precioPorKg,
          total: (r) => r.total,
          comprobante: (r) => r.comprobante,
        },
      }}
      filtros={(filas) => [
        {
          key: "tipo",
          label: "Tipo",
          opciones: [
            { value: "venta", label: "Ventas" },
            { value: "compra", label: "Compras" },
          ],
        },
        {
          key: "categoria",
          label: "Categoría",
          opciones: opcionesDe(filas, (r) => r.categoria),
        },
        {
          key: "papel",
          label: "Comprobante",
          opciones: [
            { value: "con", label: "Con papel" },
            { value: "sin", label: "Sin papel" },
          ],
        },
      ]}
      empty={
        <EmptyState
          icon={RiExchangeLine}
          title="No hay operaciones que coincidan con la búsqueda"
          hint="Probá con otro comprador o limpiá los filtros."
        />
      }
      carga={{
        titulo: "Cargar compra o venta",
        descripcion:
          "Se guarda con la operación y mueve el stock solo: una venta resta cabezas, una compra suma. No hace falta cargar nada en Hacienda.",
        campos: () => [
          {
            key: "tipo",
            label: "Tipo",
            tipo: "opcion",
            opciones: [
              { value: "venta", label: "Venta" },
              { value: "compra", label: "Compra" },
            ],
            inicial: "venta",
            medio: true,
          },
          { key: "fecha", label: "Fecha", tipo: "fecha", inicial: hoy(), medio: true },
          {
            key: "categoria",
            label: "Categoría",
            tipo: "opcion",
            opciones: categorias.map((c) => ({ value: c, label: c })),
          },
          {
            key: "contraparte",
            label: "Comprador o vendedor",
            tipo: "texto",
            sugerencias: contrapartes,
            hint: "Empezá a escribir y elegí uno que ya exista; si es nuevo, escribilo completo.",
          },
          { key: "cabezas", label: "Cabezas", tipo: "numero", paso: "1", medio: true },
          {
            key: "kilos",
            label: "Kilos",
            tipo: "numero",
            paso: "1",
            hint: "Totales de la tropa.",
            medio: true,
          },
          {
            key: "precioPorKg",
            label: "Precio por kilo",
            tipo: "numero",
            paso: "0.01",
            hint: `${simbolo} por kilo vivo. El bruto se calcula solo.`,
          },
          {
            key: "comprobante",
            label: "Comprobante",
            tipo: "texto",
            opcional: true,
            hint: "Número de la liquidación, como figura en el papel. Si no lo tenés, dejalo vacío.",
          },
        ],
        // Solo para la firma de TablaConCarga: con `persistir` la fila no se
        // arma en memoria, llega de la base al refrescar.
        aFila: (v) => ({
          id: "",
          tipo: (v.tipo === "compra" ? "compra" : "venta") as Fila["tipo"],
          fecha: v.fecha,
          categoria: v.categoria,
          cabezas: Number(v.cabezas),
          kilos: Number(v.kilos),
          precioPorKg: Number(v.precioPorKg),
          total: Number(v.kilos) * Number(v.precioPorKg),
          contraparte: v.contraparte,
          comprobante: v.comprobante || "—",
          liquidacionId: null,
          consignataria: null,
          href: null,
        }),
        persistir: (v) =>
          guardarOperacion({
            tipo: v.tipo === "compra" ? "compra" : "venta",
            fecha: v.fecha,
            categoria: v.categoria,
            cabezas: Number(v.cabezas),
            kilos: Number(v.kilos),
            precioPorKg: Number(v.precioPorKg),
            moneda,
            contraparte: v.contraparte,
            comprobante: v.comprobante,
          }),
      }}
    />
  );
}
