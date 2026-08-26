"use client";

import { useRef, useState } from "react";

import {
  CategoriasEditor,
  type Categoria,
} from "@/components/configuracion/categorias-editor";
import { PreciosEditor } from "@/components/configuracion/precios-editor";

/**
 * Categorías y precios de referencia comparten estado.
 *
 * Están en dos secciones distintas de la pantalla, pero es una sola lista: el
 * precio se carga POR categoría. Si viven separados, agregar "Vaquillona 2-3"
 * arriba no la ofrece abajo y hay que recargar para cargarle el precio.
 */

export function CategoriasYPrecios({
  inicial,
}: {
  inicial: readonly string[];
}) {
  const [categorias, setCategorias] = useState<Categoria[]>(() =>
    inicial.map((nombre, i) => ({ id: `categoria-${i}`, nombre })),
  );
  const proximoId = useRef(inicial.length);

  return (
    <>
      <section>
        <h2 className="text-h2 text-text-primary mb-4">
          Categorías de hacienda
        </h2>
        <CategoriasEditor
          categorias={categorias}
          onChange={setCategorias}
          nuevoId={() => `categoria-${proximoId.current++}`}
        />
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-4">
          Precios de referencia
        </h2>
        <PreciosEditor categorias={categorias} />
      </section>
    </>
  );
}
