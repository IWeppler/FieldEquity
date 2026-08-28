"use client";

import { useState } from "react";
import { RiAddLine, RiDeleteBinLine } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { Input } from "@/components/primitives/input";
import { Select } from "@/components/primitives/select";
import { BotonGuardar } from "@/components/configuracion/guardar";
import {
  guardarCompradores,
  guardarRubros,
} from "@/app/(app)/configuracion/acciones";

/**
 * Los dos catálogos que faltaban: rubros de gasto y compradores.
 *
 * Los dos existían solamente como texto adentro de las operaciones, y eso los
 * rompía de la misma manera: cada variante de escritura era una entidad nueva.
 * "Sanidad" y "sanidad" eran dos rubros; "Frig. Rioplatense" y "Frigorífico
 * Rioplatense", dos clientes —- y con eso la concentración de comprador, que es
 * riesgo de crédito, sale mal.
 *
 * Nada se borra: se da de baja. Un rubro dado de baja sigue explicando gastos
 * de hace tres años.
 */

type Fila = { id: string; nombre: string; tipo: string; naturaleza?: string };

const TIPOS_GASTO = [
  { value: "Fijo", label: "Fijo" },
  { value: "Variable", label: "Variable" },
];

const NATURALEZAS = [
  { value: "operativo", label: "Egresos del negocio" },
  { value: "retiro", label: "Retiro" },
];

const TIPOS_COMPRADOR = [
  { value: "frigorifico", label: "Frigorífico" },
  { value: "consignataria", label: "Consignataria" },
  { value: "remate", label: "Remate feria" },
  { value: "particular", label: "Particular" },
];

const esDeLaBase = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

function ListaEditable({
  filas,
  setFilas,
  columnas,
  etiquetaAgregar,
  children,
}: {
  filas: Fila[];
  setFilas: (f: Fila[]) => void;
  columnas: { titulo: string; render: (f: Fila) => React.ReactNode }[];
  etiquetaAgregar: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="border-border overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[32rem]">
          <thead>
            <tr className="border-border bg-surface border-b">
              {columnas.map((c) => (
                <th
                  key={c.titulo}
                  className="text-label text-text-muted px-4 py-2.5 text-left uppercase"
                >
                  {c.titulo}
                </th>
              ))}
              <th className="w-12 px-4 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {filas.map((f) => (
              <tr key={f.id}>
                {columnas.map((c) => (
                  <td key={c.titulo} className="px-4 py-2">
                    {c.render(f)}
                  </td>
                ))}
                <td className="px-4 py-2 text-right">
                  <button
                    type="button"
                    aria-label={`Quitar ${f.nombre || "la fila"}`}
                    onClick={() => setFilas(filas.filter((x) => x.id !== f.id))}
                    className="text-text-muted hover:text-danger-foreground transition-colors"
                  >
                    <RiDeleteBinLine size={16} aria-hidden />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setFilas([
              ...filas,
              {
                id: `nuevo-${Date.now()}`,
                nombre: "",
                tipo: columnas.length > 2 ? "Variable" : "frigorifico",
                naturaleza: "operativo",
              },
            ])
          }
        >
          <RiAddLine size={16} aria-hidden />
          {etiquetaAgregar}
        </Button>
      </div>

      {children}
    </div>
  );
}

export function RubrosEditor({
  inicial,
}: {
  inicial: { id: string; nombre: string; tipo: string; naturaleza: string }[];
}) {
  const [filas, setFilas] = useState<Fila[]>(inicial);

  const editar = (id: string, cambios: Partial<Fila>) =>
    setFilas(filas.map((f) => (f.id === id ? { ...f, ...cambios } : f)));

  return (
    <ListaEditable
      filas={filas}
      setFilas={setFilas}
      etiquetaAgregar="Agregar rubro"
      columnas={[
        {
          titulo: "Rubro",
          render: (f) => (
            <Input
              value={f.nombre}
              aria-label="Nombre del rubro"
              onChange={(e) => editar(f.id, { nombre: e.target.value })}
            />
          ),
        },
        {
          titulo: "Tipo",
          render: (f) => (
            <Select
              value={f.tipo}
              aria-label="Tipo de gasto"
              placeholder="Fijo o variable"
              opciones={TIPOS_GASTO}
              onValueChange={(v) => editar(f.id, { tipo: v })}
              className="h-11 w-full"
            />
          ),
        },
        {
          titulo: "Concepto",
          render: (f) => (
            <Select
              value={f.naturaleza ?? "operativo"}
              aria-label="Concepto"
              placeholder="Negocio o retiro"
              opciones={NATURALEZAS}
              onValueChange={(v) => editar(f.id, { naturaleza: v })}
              className="h-11 w-full"
            />
          ),
        },
      ]}
    >
      <BotonGuardar
        ayuda="La importación de gastos valida contra esta lista."
        onGuardar={() =>
          guardarRubros(
            filas.map((f) => ({
              id: esDeLaBase(f.id) ? f.id : undefined,
              nombre: f.nombre,
              tipo: f.tipo,
              naturaleza: f.naturaleza ?? "operativo",
            })),
          )
        }
      />
    </ListaEditable>
  );
}

export function CompradoresEditor({
  inicial,
}: {
  inicial: { id: string; nombre: string; tipo: string }[];
}) {
  const [filas, setFilas] = useState<Fila[]>(inicial);

  const editar = (id: string, cambios: Partial<Fila>) =>
    setFilas(filas.map((f) => (f.id === id ? { ...f, ...cambios } : f)));

  return (
    <ListaEditable
      filas={filas}
      setFilas={setFilas}
      etiquetaAgregar="Agregar comprador"
      columnas={[
        {
          titulo: "Comprador",
          render: (f) => (
            <Input
              value={f.nombre}
              aria-label="Nombre del comprador"
              onChange={(e) => editar(f.id, { nombre: e.target.value })}
            />
          ),
        },
        {
          titulo: "Tipo",
          render: (f) => (
            <Select
              value={f.tipo}
              aria-label="Tipo de comprador"
              placeholder="Tipo"
              opciones={TIPOS_COMPRADOR}
              onValueChange={(v) => editar(f.id, { tipo: v })}
              className="h-11 w-full"
            />
          ),
        },
      ]}
    >
      <BotonGuardar
        ayuda="De acá sale la concentración de comprador, que es riesgo de crédito."
        onGuardar={() =>
          guardarCompradores(
            filas.map((f) => ({
              id: esDeLaBase(f.id) ? f.id : undefined,
              nombre: f.nombre,
              tipo: f.tipo,
            })),
          )
        }
      />
    </ListaEditable>
  );
}
