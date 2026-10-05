"use client";

import { useRef, useState } from "react";

import {
  CategoriasEditor,
  type Categoria,
} from "@/components/configuracion/categorias-editor";
import { PreciosEditor } from "@/components/configuracion/precios-editor";
import { BotonGuardar } from "@/components/configuracion/guardar";
import { Seccion } from "@/components/configuracion/grupos";
import { guardarCategorias } from "@/app/(app)/configuracion/acciones";

/**
 * Categorías y precios de referencia comparten estado.
 *
 * Están en dos secciones distintas de la pantalla, pero es una sola lista: el
 * precio se carga POR categoría. Si viven separados, agregar "Vaquillona 2-3"
 * arriba no la ofrece abajo y hay que recargar para cargarle el precio.
 *
 * Las dos guardan en Supabase. Cuando esto vivía en estado de sesión, agregar
 * una categoría y recargar la perdía —- y peor: la importación validaba contra
 * la base, así que la planilla fallaba con "no existe la categoría" que se
 * acababa de crear en pantalla.
 */

export function CategoriasYPrecios({
  inicial,
  preciosIniciales = [],
}: {
  /** Las categorías de la base, con su id. */
  inicial: readonly { id: string; nombre: string }[];
  preciosIniciales?: { categoria: string; usdPorKg: number; fecha: string }[];
}) {
  const [categorias, setCategorias] = useState<Categoria[]>(() =>
    inicial.map((c) => ({ id: c.id, nombre: c.nombre })),
  );
  const proximoId = useRef(inicial.length);

  return (
    <>
      <Seccion
        titulo="Categorías de hacienda"
        descripcion="Es el eje de todo el stock: cada movimiento, venta y conteo cuelga de esta lista, y la importación valida contra ella."
      >
        <CategoriasEditor
          categorias={categorias}
          onChange={setCategorias}
          nuevoId={() => `categoria-${proximoId.current++}`}
        />
        <div className="mt-4">
          <BotonGuardar
            ayuda="La importación valida contra esta lista."
            onGuardar={() =>
              guardarCategorias(
                categorias.map((c) => ({
                  // Los ids nuevos son locales ("categoria-7"); la base usa
                  // uuid. Mandar uno local haría un update contra nada.
                  id: /^[0-9a-f-]{36}$/i.test(c.id) ? c.id : undefined,
                  nombre: c.nombre,
                })),
              )
            }
          />
        </div>
      </Seccion>

      <Seccion
        titulo="Precios de referencia"
        descripcion="Con esto se valúa el ganado que no se vendió. Cada carga agrega una fecha nueva: es una serie, no un valor."
      >
        <PreciosEditor categorias={categorias} iniciales={preciosIniciales} />
      </Seccion>
    </>
  );
}
