"use client";

import { useMemo, useRef, useState } from "react";
import { RiAddLine, RiDeleteBinLine, RiPriceTag3Line } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { BotonGuardar } from "@/components/configuracion/guardar";
import { guardarPrecios } from "@/app/(app)/configuracion/acciones";
import { DataTable, type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { DatePicker } from "@/components/primitives/date-picker";
import { Input } from "@/components/primitives/input";
import { Select } from "@/components/primitives/select";
import type { Categoria } from "@/components/configuracion/categorias-editor";
import { MoneyValue } from "@/components/primitives/money-value";

/**
 * Precio de mercado por categoría: lo que vale hoy lo que todavía no se vendió.
 *
 * Es el número contra el que el dashboard compara el precio realizado, así que
 * viaja con la fecha: un precio de referencia sin fecha no se puede discutir,
 * igual que la tasación de la tierra.
 */

export type PrecioReferencia = {
  id: string;
  categoria: string;
  usdPorKg: number;
  fecha: string;
};

export function PreciosEditor({
  categorias,
  iniciales = [],
}: {
  categorias: Categoria[];
  /** El último precio cargado de cada categoría, de la base. */
  iniciales?: { categoria: string; usdPorKg: number; fecha: string }[];
}) {
  const [precios, setPrecios] = useState<PrecioReferencia[]>(() =>
    iniciales.map((p, i) => ({ id: `precio-${i}`, ...p })),
  );
  const proximoId = useRef(iniciales.length);

  const opciones = categorias
    .filter((c) => c.nombre !== "")
    .map((c) => ({ value: c.nombre, label: c.nombre }));

  const columns = useMemo<Column<PrecioReferencia>[]>(
    () => [
      {
        key: "categoria",
        header: "Categoría",
        primary: true,
        cell: (p) => (
          <Select
            aria-label="Categoría"
            value={p.categoria}
            onValueChange={(v) => editar(p.id, { categoria: v })}
            placeholder="Elegí una categoría"
            opciones={opciones}
            className="h-10 w-full"
          />
        ),
      },
      {
        key: "precio",
        header: "Precio por kilo",
        numeric: true,
        cell: (p) => (
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={p.usdPorKg}
            aria-label="Precio por kilo en USD"
            onChange={(e) => editar(p.id, { usdPorKg: Number(e.target.value) })}
            className="h-10 px-3 text-right md:h-10"
          />
        ),
      },
      {
        key: "fecha",
        header: "Vigente desde",
        cell: (p) => (
          <DatePicker
            size="sm"
            aria-label="Vigente desde"
            value={p.fecha}
            onChange={(iso) => editar(p.id, { fecha: iso })}
          />
        ),
      },
      {
        key: "acciones",
        header: "",
        fullWidth: true,
        cell: (p) => (
          <Button
            variant="ghost"
            size="icon"
            className="text-text-muted hover:text-danger-foreground size-10"
            aria-label={`Eliminar el precio de ${p.categoria || "la categoría"}`}
            onClick={() => setPrecios((ps) => ps.filter((x) => x.id !== p.id))}
          >
            <RiDeleteBinLine size={18} aria-hidden />
          </Button>
        ),
      },
    ],
    [opciones],
  );

  function editar(id: string, cambios: Partial<PrecioReferencia>) {
    setPrecios((ps) => ps.map((p) => (p.id === id ? { ...p, ...cambios } : p)));
  }

  function agregar() {
    // Arranca en la primera categoría sin precio: es la que falta cargar.
    const usadas = new Set(precios.map((p) => p.categoria));
    const libre = opciones.find((o) => !usadas.has(o.value));
    setPrecios((ps) => [
      ...ps,
      {
        id: `precio-${proximoId.current++}`,
        categoria: libre?.value ?? "",
        usdPorKg: 0,
        fecha: new Date().toISOString().slice(0, 10),
      },
    ]);
  }

  if (precios.length === 0) {
    return (
      <EmptyState
        icon={RiPriceTag3Line}
        title="Cargá el primer precio de referencia"
        hint="Con el precio de mercado por categoría, el dashboard puede comparar lo que valés contra lo que estás realizando en cada venta."
        action={
          <Button size="field" onClick={agregar}>
            Cargar precio
          </Button>
        }
      />
    );
  }

  const cargados = precios.filter((p) => p.usdPorKg > 0).length;

  return (
    <div className="flex flex-col gap-3">
      <DataTable columns={columns} rows={precios} rowKey={(p) => p.id} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-text-muted">
          {cargados} de {categorias.length} categorías con precio · el más alto
          es{" "}
          <MoneyValue
            value={Math.max(...precios.map((p) => p.usdPorKg))}
            porKg
          />
        </p>
        <Button variant="outline" size="sm" onClick={agregar}>
          <RiAddLine size={16} aria-hidden />
          Agregar precio
        </Button>
      </div>

      {/* Guardar agrega una fila con la fecha de hoy en vez de pisar la
          anterior: el precio de referencia es una serie, y borrar el de marzo
          para escribir el de agosto hace imposible explicar por qué el ganado
          valía otra cosa hace cinco meses. */}
      <BotonGuardar
        ayuda="Se guarda con la fecha de hoy, sin pisar los anteriores."
        onGuardar={() =>
          guardarPrecios(
            precios
              .filter((p) => p.categoria && p.usdPorKg > 0)
              .map((p) => ({ categoria: p.categoria, usdPorKg: p.usdPorKg })),
          )
        }
      />
    </div>
  );
}
