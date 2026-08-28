"use client";

import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RiAddLine, RiDeleteBinLine, RiMapPin2Line } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { BotonGuardar } from "@/components/configuracion/guardar";
import { guardarPotreros } from "@/app/(app)/configuracion/acciones";

/** Un id de la base es un uuid; los locales son "potrero-3". */
const esDeLaBase = (id: string) => /^[0-9a-f-]{36}$/i.test(id);
import { DataTable, type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { Input } from "@/components/primitives/input";
import { filtrarYPaginar, type ParamsTabla } from "@/lib/tabla";

/**
 * Los potreros, editables en la misma grilla donde se leen.
 *
 * No hay modo edición ni modal: el potrero se escribe donde está. Son cuatro
 * filas de dos campos; mandar eso a un formulario aparte es agregarle dos
 * clicks a corregir un tipeo.
 *
 * Ordena por cabecera igual que las demás tablas, con el orden en la URL. La
 * diferencia es que acá las filas se editan, así que el orden se congela
 * mientras un campo tiene el foco: renombrar "El Bajo" a "La Loma" haría saltar
 * la fila a otro lugar en medio de la palabra.
 */

export type Potrero = { id: string; nombre: string; hectareas: number };

export function PotrerosEditor({
  inicial,
}: {
  inicial: readonly { id?: string; nombre: string; hectareas: number }[];
}) {
  const [potreros, setPotreros] = useState<Potrero[]>(() =>
    inicial.map((p, i) => ({ id: p.id ?? `potrero-${i}`, ...p })),
  );
  const proximoId = useRef(inicial.length);
  const [congelado, setCongelado] = useState<string[] | null>(null);

  const searchParams = useSearchParams();

  const columns = useMemo<Column<Potrero>[]>(
    () => [
      {
        key: "nombre",
        header: "Potrero",
        primary: true,
        sortable: true,
        cell: (p) => (
          <Input
            value={p.nombre}
            aria-label="Nombre del potrero"
            onChange={(e) => editar(p.id, { nombre: e.target.value })}
            aria-invalid={p.nombre.trim() === "" || undefined}
            className="h-10 px-3 md:h-10"
          />
        ),
      },
      {
        key: "ha",
        header: "Hectáreas",
        numeric: true,
        sortable: true,
        cell: (p) => (
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            value={p.hectareas}
            aria-label="Hectáreas del potrero"
            onChange={(e) =>
              editar(p.id, { hectareas: Number(e.target.value) })
            }
            className="h-10 px-3 text-right md:h-10"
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
            aria-label={`Eliminar ${p.nombre || "potrero"}`}
            onClick={() => eliminar(p.id)}
          >
            <RiDeleteBinLine size={18} aria-hidden />
          </Button>
        ),
      },
    ],
    [],
  );

  function editar(id: string, cambios: Partial<Potrero>) {
    setPotreros((filas) =>
      filas.map((p) => (p.id === id ? { ...p, ...cambios } : p)),
    );
  }

  function eliminar(id: string) {
    setPotreros((filas) => filas.filter((p) => p.id !== id));
  }

  function agregar() {
    const id = `potrero-${proximoId.current++}`;
    setPotreros((filas) => [...filas, { id, nombre: "", hectareas: 0 }]);
  }

  // El orden lo escriben las cabeceras en la URL; acá se lee y se aplica sobre
  // el estado local, con la misma función que usan las páginas del servidor.
  const params: ParamsTabla = Object.fromEntries(searchParams.entries());
  const { filas, orden } = filtrarYPaginar(potreros, params, {
    ordenables: {
      nombre: (p) => p.nombre,
      ha: (p) => p.hectareas,
    },
    paginar: false,
  });

  const ordenadas = congelado
    ? congelado
        .map((id) => potreros.find((p) => p.id === id))
        .filter((p): p is Potrero => p !== undefined)
        // Una fila agregada con el foco adentro todavía no está en el congelado.
        .concat(potreros.filter((p) => !congelado.includes(p.id)))
    : filas;

  const hectareas = potreros.reduce((a, p) => a + p.hectareas, 0);

  return (
    <div
      className="flex flex-col gap-3"
      onFocusCapture={() => setCongelado(filas.map((p) => p.id))}
      onBlurCapture={() => setCongelado(null)}
    >
      {potreros.length === 0 ? (
        <EmptyState
          icon={RiMapPin2Line}
          title="Cargá el primer potrero"
          hint="Los potreros son a dónde se mueve la hacienda: sin ellos un movimiento no tiene destino."
          action={
            <Button size="field" onClick={agregar}>
              Agregar potrero
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          rows={ordenadas}
          rowKey={(p) => p.id}
          orden={orden}
        />
      )}

      {potreros.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-body-sm text-text-muted">
            {potreros.length} potreros · {hectareas.toLocaleString("es-AR")} ha
          </p>
          <Button variant="outline" size="sm" onClick={agregar}>
            <RiAddLine size={16} aria-hidden />
            Agregar potrero
          </Button>
        </div>
      )}

      {/* Sin este paso el potrero existía solo en la pantalla, y la
          importación lo rechazaba con "no existe". */}
      <BotonGuardar
        ayuda="Los potreros son el destino de cada movimiento."
        onGuardar={() =>
          guardarPotreros(
            potreros.map((p) => ({
              id: esDeLaBase(p.id) ? p.id : undefined,
              nombre: p.nombre,
              hectareas: Number.isFinite(p.hectareas) ? p.hectareas : null,
            })),
          )
        }
      />
    </div>
  );
}
