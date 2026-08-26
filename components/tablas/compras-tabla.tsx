"use client";

import { RiTruckLine } from "@remixicon/react";

import { TablaConCarga } from "@/components/carga/tabla-con-carga";
import { useMoneda } from "@/components/moneda/moneda-provider";
import { type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { MoneyValue } from "@/components/primitives/money-value";
import { opcionesDe } from "@/lib/tabla";
import { formatDate, formatHead, formatKg } from "@/lib/format";

export type Compra = {
  fecha: string;
  categoria: string;
  cabezas: number;
  kilos: number;
  precioPorKg: number;
  total: number;
  vendedor: string;
};

const columns: Column<Compra>[] = [
  {
    key: "categoria",
    header: "Compra",
    primary: true,
    sortable: true,
    cell: (c) => `${c.categoria} · ${formatDate(c.fecha)}`,
  },
  {
    key: "vendedor",
    header: "Vendedor",
    sortable: true,
    cell: (c) => c.vendedor,
  },
  {
    key: "cabezas",
    header: "Cabezas",
    numeric: true,
    sortable: true,
    cell: (c) => <span data-numeric>{formatHead(c.cabezas)}</span>,
  },
  {
    key: "kilos",
    header: "Kilos",
    numeric: true,
    sortable: true,
    cell: (c) => (
      <span data-numeric>
        {formatKg(c.kilos, { unit: false, decimals: 0 })}
      </span>
    ),
  },
  {
    key: "precio",
    header: "Precio",
    numeric: true,
    sortable: true,
    cell: (c) => <MoneyValue value={c.precioPorKg} porKg />,
  },
  {
    key: "total",
    header: "Total",
    numeric: true,
    sortable: true,
    cell: (c) => <MoneyValue value={c.total} className="font-semibold" />,
  },
];

const hoy = () => new Date().toISOString().slice(0, 10);

export function ComprasTabla({
  inicial,
  categorias,
}: {
  inicial: readonly Compra[];
  categorias: readonly string[];
}) {
  // Se carga en la moneda que esté elegida arriba —- pesos por defecto —- y se
  // guarda en dólares, que es como viaja la plata adentro del sistema. Pedirle
  // al que carga que convierta de cabeza es pedirle que se equivoque.
  const { moneda, aCanonico } = useMoneda();
  const simbolo = moneda === "ARS" ? "$" : "USD";

  return (
    <TablaConCarga
      inicial={inicial}
      columns={columns}
      rowKey={(c, i) => `${c.fecha}-${c.categoria}-${i}`}
      unidad="compras"
      busqueda={{ placeholder: "Buscar vendedor o categoría" }}
      opcionesTabla={{
        buscarEn: (c) => [c.vendedor, c.categoria],
        filtros: [{ key: "categoria", valor: (c) => c.categoria }],
        ordenables: {
          categoria: (c) => c.categoria,
          vendedor: (c) => c.vendedor,
          cabezas: (c) => c.cabezas,
          kilos: (c) => c.kilos,
          precio: (c) => c.precioPorKg,
          total: (c) => c.total,
        },
      }}
      filtros={(filas) => [
        {
          key: "categoria",
          label: "Categoría",
          opciones: opcionesDe(filas, (c) => c.categoria),
        },
      ]}
      empty={
        <EmptyState
          icon={RiTruckLine}
          title="No hay compras que coincidan con la búsqueda"
          hint="Probá con otro vendedor o limpiá los filtros."
        />
      }
      carga={{
        titulo: "Cargar una compra",
        descripcion:
          "El total sale de los kilos por el precio: se calcula solo, no se escribe.",
        campos: () => [
          { key: "fecha", label: "Fecha", tipo: "fecha", inicial: hoy() },
          {
            key: "categoria",
            label: "Categoría",
            tipo: "opcion",
            opciones: categorias.map((c) => ({ value: c, label: c })),
          },
          { key: "vendedor", label: "Vendedor", tipo: "texto" },
          { key: "cabezas", label: "Cabezas", tipo: "numero", paso: "1" },
          {
            key: "kilos",
            label: "Kilos",
            tipo: "numero",
            paso: "1",
            hint: "Kilos totales de la tropa, no promedio por cabeza.",
          },
          {
            key: "precioPorKg",
            label: "Precio por kilo",
            tipo: "numero",
            paso: "0.01",
            hint: `${simbolo} por kilo vivo.`,
          },
        ],
        aFila: (v) => {
          const kilos = Number(v.kilos);
          const precioPorKg = aCanonico(Number(v.precioPorKg));
          return {
            fecha: v.fecha,
            categoria: v.categoria,
            vendedor: v.vendedor,
            cabezas: Number(v.cabezas),
            kilos,
            precioPorKg,
            total: Math.round(kilos * precioPorKg),
          };
        },
      }}
    />
  );
}
