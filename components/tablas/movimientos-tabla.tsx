"use client";

import { RiSeedlingLine } from "@remixicon/react";

import { TablaConCarga } from "@/components/carga/tabla-con-carga";
import { type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { opcionesDe } from "@/lib/tabla";
import { formatDate, formatHead } from "@/lib/format";

export type Movimiento = {
  fecha: string;
  tipo: string;
  categoria: string;
  cantidad: number;
  potrero: string;
};

const columns: Column<Movimiento>[] = [
  {
    key: "tipo",
    header: "Movimiento",
    primary: true,
    sortable: true,
    cell: (r) => `${r.tipo} · ${r.categoria}`,
  },
  {
    key: "fecha",
    header: "Fecha",
    sortable: true,
    cell: (r) => formatDate(r.fecha),
  },
  { key: "potrero", header: "Potrero", sortable: true, cell: (r) => r.potrero },
  {
    key: "cantidad",
    header: "Cantidad",
    numeric: true,
    sortable: true,
    cell: (r) => (
      <span
        data-numeric
        className={r.cantidad < 0 ? "text-danger-foreground" : undefined}
      >
        {r.cantidad > 0 ? "+" : ""}
        {formatHead(r.cantidad)}
      </span>
    ),
  },
];

const hoy = () => new Date().toISOString().slice(0, 10);

export function MovimientosTabla({
  inicial,
  categorias,
  potreros,
}: {
  inicial: readonly Movimiento[];
  categorias: readonly string[];
  potreros: readonly string[];
}) {
  return (
    <TablaConCarga
      inicial={inicial}
      columns={columns}
      rowKey={(r, i) => `${r.fecha}-${r.tipo}-${i}`}
      unidad="movimientos"
      busqueda={{ placeholder: "Buscar tipo, categoría o potrero" }}
      opcionesTabla={{
        buscarEn: (r) => [r.tipo, r.categoria, r.potrero],
        filtros: [
          { key: "tipo", valor: (r) => r.tipo },
          { key: "categoria", valor: (r) => r.categoria },
        ],
        ordenables: {
          tipo: (r) => `${r.tipo} ${r.categoria}`,
          fecha: (r) => r.fecha,
          potrero: (r) => r.potrero,
          cantidad: (r) => r.cantidad,
        },
      }}
      filtros={(filas) => [
        {
          key: "tipo",
          label: "Tipo",
          opciones: opcionesDe(filas, (r) => r.tipo),
        },
        {
          key: "categoria",
          label: "Categoría",
          opciones: opcionesDe(filas, (r) => r.categoria),
        },
      ]}
      empty={
        <EmptyState
          icon={RiSeedlingLine}
          title="No hay movimientos que coincidan con la búsqueda"
          hint="Probá con otro potrero o limpiá los filtros."
        />
      }
      carga={{
        titulo: "Cargar un movimiento",
        descripcion:
          "Una salida se carga en negativo: una venta de 12 novillos es -12.",
        campos: (filas) => [
          { key: "fecha", label: "Fecha", tipo: "fecha", inicial: hoy() },
          {
            key: "tipo",
            label: "Tipo",
            tipo: "opcion",
            opciones: opcionesDe(filas, (r) => r.tipo),
          },
          {
            key: "categoria",
            label: "Categoría",
            tipo: "opcion",
            opciones: categorias.map((c) => ({ value: c, label: c })),
          },
          {
            key: "potrero",
            label: "Potrero",
            tipo: "opcion",
            opciones: potreros.map((p) => ({ value: p, label: p })),
          },
          {
            key: "cantidad",
            label: "Cantidad",
            tipo: "numero",
            paso: "1",
            hint: "Cabezas. En negativo si salen del rodeo.",
          },
        ],
        aFila: (v) => ({
          fecha: v.fecha,
          tipo: v.tipo,
          categoria: v.categoria,
          potrero: v.potrero,
          cantidad: Number(v.cantidad),
        }),
      }}
    />
  );
}
