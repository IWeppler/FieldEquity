"use client";

import { RiSeedlingLine } from "@remixicon/react";

import { TablaConCarga } from "@/components/carga/tabla-con-carga";
import { type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import {
  guardarMovimiento,
  type NuevoMovimiento,
} from "@/app/(app)/hacienda/acciones";
import { opcionesDe } from "@/lib/tabla";
import { formatDate, formatHead } from "@/lib/format";

/**
 * El libro del rodeo: todo lo que sumó o restó cabezas.
 *
 * Las compras y ventas aparecen acá pero se cargan en Operaciones, con su
 * plata y su papel. Lo que se carga acá es lo que no tiene precio:
 * nacimientos, muertes, cambios de categoría y ajustes.
 */

export type Movimiento = {
  fecha: string;
  tipo: string;
  categoria: string;
  cantidad: number;
  potrero: string;
  href?: string | null;
  /** Motivo cargado, o la compra o venta de la que sale la fila. */
  detalle?: string | null;
};

const columns: Column<Movimiento>[] = [
  {
    key: "tipo",
    header: "Movimiento",
    primary: true,
    sortable: true,
    ayuda:
      "Qué pasó y con qué categoría. Las compras y ventas vienen de Operaciones: tocá la fila para ver la operación con su papel.",
    cell: (r) => `${r.tipo} · ${r.categoria}`,
  },
  {
    key: "fecha",
    header: "Fecha",
    sortable: true,
    cell: (r) => formatDate(r.fecha),
  },
  {
    key: "motivo",
    header: "Motivo",
    fullWidth: true,
    ayuda:
      "Por qué pasó. En una compra o venta, con quién y con qué comprobante; en el resto, lo que se anotó al cargarlo.",
    cell: (r) =>
      r.detalle ? (
        <span className="text-text-secondary">{r.detalle}</span>
      ) : (
        <span className="text-text-muted">Sin motivo anotado</span>
      ),
  },
  {
    key: "cantidad",
    header: "Cabezas",
    numeric: true,
    sortable: true,
    ayuda: "Positivo si entran al campo, negativo si salen.",
    cell: (r) => (
      <span
        data-numeric
        className={r.cantidad < 0 ? "text-danger-foreground" : "text-accent-text"}
      >
        {r.cantidad > 0 ? "+" : "−"}
        {formatHead(Math.abs(r.cantidad))}
      </span>
    ),
  },
];

/** Lo que se carga desde acá. Compra y venta no: van en Operaciones. */
const TIPOS: { value: NuevoMovimiento["tipo"]; label: string }[] = [
  { value: "nacimiento", label: "Nacimiento" },
  { value: "muerte", label: "Muerte" },
  { value: "recategorizacion", label: "Cambio de categoría" },
  { value: "ajuste", label: "Ajuste" },
];

const hoy = () => new Date().toISOString().slice(0, 10);

export function MovimientosTabla({
  inicial,
  categorias,
}: {
  inicial: readonly Movimiento[];
  categorias: readonly string[];
}) {
  const opcionesCategoria = categorias.map((c) => ({ value: c, label: c }));

  return (
    <TablaConCarga
      inicial={inicial}
      columns={columns}
      rowKey={(r, i) => `${r.fecha}-${r.tipo}-${r.categoria}-${i}`}
      rowHref={(r) => r.href ?? null}
      unidad="movimientos"
      busqueda={{ placeholder: "Buscar tipo, categoría o motivo" }}
      opcionesTabla={{
        buscarEn: (r) => [r.tipo, r.categoria, r.detalle],
        filtros: [
          { key: "tipo", valor: (r) => r.tipo },
          { key: "categoria", valor: (r) => r.categoria },
        ],
        ordenables: {
          tipo: (r) => `${r.tipo} ${r.categoria}`,
          fecha: (r) => r.fecha,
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
          hint="Probá con otro tipo o limpiá los filtros."
        />
      }
      carga={{
        titulo: "Cargar un movimiento",
        descripcion:
          "Nacimientos, muertes, cambios de categoría y ajustes. Las compras y ventas se cargan en Operaciones › Compras y ventas y aparecen acá solas.",
        campos: () => [
          { key: "fecha", label: "Fecha", tipo: "fecha", inicial: hoy(), medio: true },
          {
            key: "tipo",
            label: "Tipo",
            tipo: "opcion",
            opciones: TIPOS,
            inicial: "nacimiento",
            medio: true,
          },
          {
            key: "categoria",
            label: "Categoría",
            tipo: "opcion",
            opciones: opcionesCategoria,
            medio: true,
            hint: "En un cambio de categoría, la de origen.",
          },
          {
            key: "destino",
            label: "Pasa a",
            tipo: "opcion",
            opciones: opcionesCategoria,
            opcional: true,
            medio: true,
            hint: "Solo en un cambio de categoría.",
          },
          {
            key: "cantidad",
            label: "Cabezas",
            tipo: "numero",
            paso: "1",
            hint: "En positivo: el tipo ya dice si suma o resta. Solo un ajuste puede ser negativo.",
          },
          {
            key: "motivo",
            label: "Motivo",
            tipo: "texto",
            opcional: true,
            hint: "Qué pasó: “mordedura de víbora”, “terneros de la parición de otoño”. En un ajuste es obligatorio.",
          },
        ],
        // Solo para la firma de TablaConCarga: con `persistir` la fila llega
        // de la base al refrescar.
        aFila: (v) => ({
          fecha: v.fecha,
          tipo: v.tipo,
          categoria: v.categoria,
          cantidad: Number(v.cantidad),
          potrero: "—",
          detalle: v.motivo || null,
        }),
        persistir: (v) =>
          guardarMovimiento({
            fecha: v.fecha,
            tipo: v.tipo as NuevoMovimiento["tipo"],
            categoria: v.categoria,
            categoriaDestino: v.destino || undefined,
            cantidad: Number(v.cantidad),
            motivo: v.motivo,
          }),
      }}
    />
  );
}
