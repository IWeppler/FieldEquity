"use client";

import { RiFileList3Line } from "@remixicon/react";

import { TablaConCarga } from "@/components/carga/tabla-con-carga";
import { useMoneda } from "@/components/moneda/moneda-provider";
import { type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { MoneyValue } from "@/components/primitives/money-value";
import { opcionesDe } from "@/lib/tabla";
import { formatDate, formatHead, formatKg } from "@/lib/format";

export type Venta = {
  fecha: string;
  categoria: string;
  cabezas: number;
  kilos: number;
  precioPorKg: number;
  total: number;
  comprador: string;
};

const columns: Column<Venta>[] = [
  {
    key: "categoria",
    header: "Venta",
    primary: true,
    sortable: true,
    cell: (v) => `${v.categoria} · ${formatDate(v.fecha)}`,
  },
  {
    key: "comprador",
    header: "Comprador",
    sortable: true,
    cell: (v) => v.comprador,
  },
  {
    key: "cabezas",
    header: "Cabezas",
    numeric: true,
    sortable: true,
    cell: (v) => <span data-numeric>{formatHead(v.cabezas)}</span>,
  },
  {
    key: "kilos",
    header: "Kilos",
    numeric: true,
    sortable: true,
    cell: (v) => (
      <span data-numeric>
        {formatKg(v.kilos, { unit: false, decimals: 0 })}
      </span>
    ),
  },
  {
    key: "precio",
    header: "Precio",
    numeric: true,
    sortable: true,
    cell: (v) => <MoneyValue value={v.precioPorKg} porKg />,
  },
  {
    key: "total",
    header: "Total",
    numeric: true,
    sortable: true,
    cell: (v) => <MoneyValue value={v.total} className="font-semibold" />,
  },
];

const hoy = () => new Date().toISOString().slice(0, 10);

export function VentasTabla({
  inicial,
  categorias,
}: {
  inicial: readonly Venta[];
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
      rowKey={(v, i) => `${v.fecha}-${v.categoria}-${i}`}
      unidad="ventas"
      busqueda={{ placeholder: "Buscar comprador o categoría" }}
      opcionesTabla={{
        buscarEn: (v) => [v.comprador, v.categoria],
        filtros: [
          { key: "categoria", valor: (v) => v.categoria },
          { key: "comprador", valor: (v) => v.comprador },
        ],
        ordenables: {
          categoria: (v) => v.categoria,
          comprador: (v) => v.comprador,
          cabezas: (v) => v.cabezas,
          kilos: (v) => v.kilos,
          precio: (v) => v.precioPorKg,
          total: (v) => v.total,
        },
      }}
      filtros={(filas) => [
        {
          key: "categoria",
          label: "Categoría",
          opciones: opcionesDe(filas, (v) => v.categoria),
        },
        {
          key: "comprador",
          label: "Comprador",
          opciones: opcionesDe(filas, (v) => v.comprador),
        },
      ]}
      empty={
        <EmptyState
          icon={RiFileList3Line}
          title="No hay ventas que coincidan con la búsqueda"
          hint="Probá con otro comprador o limpiá los filtros."
        />
      }
      carga={{
        titulo: "Cargar una venta",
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
          { key: "comprador", label: "Comprador", tipo: "texto" },
          {
            key: "kilos",
            label: "Kilos",
            tipo: "numero",
            paso: "1",
            hint: "Kilos totales de la tropa, no promedio por cabeza.",
          },
          // Los dos números cortos comparten renglón: cada uno solo estiraba
          // el formulario sin agregar nada.
          {
            key: "cabezas",
            label: "Cabezas",
            tipo: "numero",
            paso: "1",
            medio: true,
          },
          {
            key: "precioPorKg",
            label: "Precio por kilo",
            tipo: "numero",
            paso: "0.01",
            hint: `${simbolo} por kilo vivo.`,
            medio: true,
          },
        ],
        aFila: (v) => {
          const kilos = Number(v.kilos);
          const precioPorKg = aCanonico(Number(v.precioPorKg));
          return {
            fecha: v.fecha,
            categoria: v.categoria,
            comprador: v.comprador,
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
