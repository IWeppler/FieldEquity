"use client";

import { useState } from "react";
import { RiAddLine, RiCloseLine } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { cn } from "@/lib/utils";

/**
 * Las categorías de hacienda, editables sin salir del chip.
 *
 * Un click en el nombre lo convierte en campo, Enter confirma y Escape
 * cancela. Es la lista más corta de la pantalla y la que más se corrige —
 * "Vaquillona" contra "Vaquillona 2-3" cambia según el establecimiento.
 *
 * Controlado: la lista vive arriba porque los precios de referencia eligen
 * de la misma lista, y una categoría recién agregada tiene que aparecer ahí
 * sin recargar.
 */

export type Categoria = { id: string; nombre: string };

export type CategoriasEditorProps = {
  categorias: Categoria[];
  onChange: (categorias: Categoria[]) => void;
  /** Devuelve un id nuevo, para que los ids los reparta un solo lugar. */
  nuevoId: () => string;
};

export function CategoriasEditor({
  categorias,
  onChange,
  nuevoId,
}: CategoriasEditorProps) {
  const [editando, setEditando] = useState<string | null>(null);
  const [borrador, setBorrador] = useState("");

  function confirmar() {
    if (editando === null) return;
    const nombre = borrador.trim();
    // Una categoría sin nombre no es una categoría: si quedó vacía, se va.
    onChange(
      nombre === ""
        ? categorias.filter((c) => c.id !== editando)
        : categorias.map((c) => (c.id === editando ? { ...c, nombre } : c)),
    );
    setEditando(null);
  }

  function cancelar() {
    // Cancelar sobre un chip recién agregado lo saca: nunca llegó a existir.
    onChange(categorias.filter((c) => c.nombre !== "" || c.id !== editando));
    setEditando(null);
  }

  function agregar() {
    const id = nuevoId();
    onChange([...categorias, { id, nombre: "" }]);
    setEditando(id);
    setBorrador("");
  }

  return (
    <ul className="flex flex-wrap items-center gap-2">
      {categorias.map((c) => (
        <li key={c.id}>
          {editando === c.id ? (
            <input
              autoFocus
              value={borrador}
              onChange={(e) => setBorrador(e.target.value)}
              onBlur={confirmar}
              onKeyDown={(e) => {
                if (e.key === "Enter") confirmar();
                if (e.key === "Escape") cancelar();
              }}
              aria-label="Nombre de la categoría"
              className={cn(
                "border-accent-text bg-background text-body-sm text-text-primary",
                "rounded-pill h-[42px] w-44 border px-4 outline-none",
              )}
            />
          ) : (
            <div className="border-border bg-surface rounded-pill flex items-center border">
              <button
                type="button"
                onClick={() => {
                  setEditando(c.id);
                  setBorrador(c.nombre);
                }}
                className="text-body-sm text-text-primary hover:text-accent-text py-2 pl-4"
              >
                {c.nombre}
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange(categorias.filter((x) => x.id !== c.id))
                }
                aria-label={`Eliminar ${c.nombre}`}
                className="text-text-muted hover:text-danger-foreground py-2 pr-3 pl-2"
              >
                <RiCloseLine size={15} aria-hidden />
              </button>
            </div>
          )}
        </li>
      ))}

      <li>
        <Button variant="outline" size="sm" onClick={agregar}>
          <RiAddLine size={16} aria-hidden />
          Agregar categoría
        </Button>
      </li>
    </ul>
  );
}
