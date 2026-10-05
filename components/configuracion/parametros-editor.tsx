"use client";

import { useState } from "react";

import { Input } from "@/components/primitives/input";
import {
  PARAMETROS_POR_DEFECTO,
  type ParametroCategoria,
} from "@/lib/parametros-categoria";
import { equivalentesVaca, kilosDeStock } from "@/lib/agronomia";
import { BotonGuardar } from "@/components/configuracion/guardar";
import { guardarCategorias } from "@/app/(app)/configuracion/acciones";
import { formatHead, formatKg } from "@/lib/format";

/**
 * Peso promedio y equivalente vaca, por categoría.
 *
 * Estas dos columnas desbloquean casi toda la agronomía del sistema: sin peso
 * no hay kilos de inventario —- y sin kilos de inventario, kilos vendidos se
 * confunde con producción—- y sin equivalente vaca no hay carga animal.
 *
 * Los valores que vienen cargados son de referencia (escala de Cocimano,
 * INTA). Están para que el sistema calcule desde el primer día, no porque sean
 * los de este ganado: el peso real lo sabe quien lo mira todos los días, y por
 * eso las dos columnas se editan.
 *
 * Abajo, en vivo, qué le hace cada cambio al ganado de hoy. Un parámetro que se
 * toca a ciegas es un parámetro que se toca mal.
 */
export function ParametrosEditor({
  inicial = PARAMETROS_POR_DEFECTO,
  categorias = [],
  stock = [],
  hectareas = 0,
}: {
  inicial?: ParametroCategoria[];
  /** Las categorías de la base, para poder guardar contra su id. */
  categorias?: { id: string; nombre: string }[];
  stock?: readonly { categoria: string; cabezas: number }[];
  hectareas?: number;
}) {
  const [parametros, setParametros] = useState<ParametroCategoria[]>(inicial);

  function editar(categoria: string, cambios: Partial<ParametroCategoria>) {
    setParametros((ps) =>
      ps.map((p) => (p.categoria === categoria ? { ...p, ...cambios } : p)),
    );
  }

  // El stock trae su propia pesada, así que acá se ignora a propósito: se
  // muestra qué pasaría si los kilos salieran SOLO de estos parámetros, que es
  // lo que ocurre con toda categoría sin pesada cargada.
  const soloCabezas = stock.map((s) => ({
    categoria: s.categoria,
    cabezas: s.cabezas,
  }));
  const kilos = kilosDeStock(soloCabezas, parametros);
  const ev = equivalentesVaca(soloCabezas, parametros);

  return (
    <div className="flex flex-col gap-4">
      <div className="border-border overflow-hidden rounded-lg border">
        <table className="w-full">
          <thead>
            <tr className="border-border bg-surface border-b">
              <th className="text-label text-text-muted px-4 py-2.5 text-left uppercase">
                Categoría
              </th>
              <th className="text-label text-text-muted px-4 py-2.5 text-right uppercase">
                Peso prom. (kg)
              </th>
              <th className="text-label text-text-muted px-4 py-2.5 text-right uppercase">
                Equivalente vaca
              </th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {parametros.map((p) => (
              <tr key={p.categoria}>
                <td className="text-body-sm text-text-primary px-4 py-2">
                  {p.categoria}
                </td>
                <td className="px-4 py-2">
                  <Input
                    type="number"
                    step="1"
                    inputMode="decimal"
                    aria-label={`Peso promedio de ${p.categoria}`}
                    value={p.pesoKg}
                    onChange={(e) =>
                      editar(p.categoria, { pesoKg: Number(e.target.value) })
                    }
                    className="text-right"
                  />
                </td>
                <td className="px-4 py-2">
                  <Input
                    type="number"
                    step="0.05"
                    inputMode="decimal"
                    aria-label={`Equivalente vaca de ${p.categoria}`}
                    value={p.equivalenteVaca}
                    onChange={(e) =>
                      editar(p.categoria, {
                        equivalenteVaca: Number(e.target.value),
                      })
                    }
                    className="text-right"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-border bg-surface grid grid-cols-1 gap-4 rounded-lg border p-4 sm:grid-cols-3">
        <div>
          <p className="text-label text-text-muted uppercase">
            Inventario con estos pesos
          </p>
          <p data-numeric className="text-h3 text-text-primary mt-1">
            {formatKg(kilos, { unit: false, decimals: 0 })} kg
          </p>
        </div>
        <div>
          <p className="text-label text-text-muted uppercase">
            Equivalentes vaca
          </p>
          <p data-numeric className="text-h3 text-text-primary mt-1">
            {formatHead(Math.round(ev))} EV
          </p>
        </div>
        <div>
          <p className="text-label text-text-muted uppercase">Carga</p>
          <p data-numeric className="text-h3 text-text-primary mt-1">
            {hectareas > 0 ? (ev / hectareas).toFixed(2) : "—"} EV/ha
          </p>
        </div>
      </div>

      <BotonGuardar
        ayuda="Sin peso no hay kilos de inventario, y sin kilos no hay producción."
        onGuardar={() =>
          guardarCategorias(
            parametros.map((p) => ({
              id: categorias.find((c) => c.nombre === p.categoria)?.id,
              nombre: p.categoria,
              pesoPromedioKg: p.pesoKg,
              equivalenteVaca: p.equivalenteVaca,
            })),
          )
        }
      />

      <p className="text-caption text-text-muted">
        Los valores que vienen cargados son de referencia (escala de Cocimano,
        INTA) y sirven para arrancar. Cuando una categoría tiene pesada real en
        el stock, esa manda; el peso de acá se usa donde no hay pesada.
      </p>
    </div>
  );
}
