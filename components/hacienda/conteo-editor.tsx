"use client";

import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { DatePicker } from "@/components/primitives/date-picker";
import { Field, Input } from "@/components/primitives/input";
import { Select } from "@/components/primitives/select";
import { BotonGuardar } from "@/components/configuracion/guardar";
import { guardarConteo } from "@/app/(app)/hacienda/acciones";
import { formatHead, formatKg } from "@/lib/format";

/**
 * Cargar un conteo de hacienda.
 *
 * Es el dato que faltaba para poder calcular producción hacia atrás: sin una
 * existencia de apertura, "kilos producidos" se estima —- y una estimación
 * arrastrada cinco años deja de ser una estimación y pasa a ser un número
 * inventado con historia.
 *
 * Tres tipos, y la diferencia importa:
 *   - **apertura**: con qué arranca el ejercicio. Es el que desbloquea todo.
 *   - **conteo**: una recorrida cualquiera. Sirve para reconciliar.
 *   - **cierre**: la foto final de la campaña, la que se valúa.
 *
 * El peso promedio es opcional: si no está, se usa el parámetro de la
 * categoría. Cargarlo es mejor —- es la pesada real —- pero exigirlo haría que
 * nadie cargue el conteo, y un conteo sin pesos vale mucho más que ninguno.
 */

const TIPOS = [
  { value: "conteo", label: "Recorrida (conteo)" },
  { value: "apertura", label: "Apertura de ejercicio" },
  { value: "cierre", label: "Cierre de ejercicio" },
];

type Fila = { categoriaId: string; cabezas: string; peso: string };

export function ConteoEditor({
  categorias,
  potreros,
  fechaSugerida,
  onGuardado,
}: {
  categorias: { id: string; nombre: string; pesoPromedioKg: number | null }[];
  potreros: { id: string; nombre: string }[];
  fechaSugerida: string;
  /** Se llama cuando el conteo quedó guardado: el modal lo usa para cerrarse. */
  onGuardado?: () => void;
}) {
  const [fecha, setFecha] = useState(fechaSugerida);
  const [tipo, setTipo] = useState("conteo");
  const [potreroId, setPotreroId] = useState("");
  const [filas, setFilas] = useState<Record<string, Fila>>(() =>
    Object.fromEntries(
      categorias.map((c) => [
        c.id,
        { categoriaId: c.id, cabezas: "", peso: "" },
      ]),
    ),
  );

  const editar = (id: string, cambios: Partial<Fila>) =>
    setFilas((f) => ({ ...f, [id]: { ...f[id], ...cambios } }));

  const cargadas = categorias
    .map((c) => ({ ...c, fila: filas[c.id] }))
    .filter((c) => c.fila?.cabezas !== "" && Number(c.fila.cabezas) >= 0);

  const cabezas = cargadas.reduce((a, c) => a + Number(c.fila.cabezas), 0);
  const kilos = cargadas.reduce(
    (a, c) =>
      a +
      Number(c.fila.cabezas) * (Number(c.fila.peso) || c.pesoPromedioKg || 0),
    0,
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Fecha del conteo" htmlFor="conteo-fecha">
          <DatePicker id="conteo-fecha" value={fecha} onChange={setFecha} />
        </Field>

        <Field
          label="Tipo"
          htmlFor="conteo-tipo"
          hint="La apertura es la que habilita medir producción."
        >
          <Select
            id="conteo-tipo"
            value={tipo}
            placeholder="Elegí el tipo"
            opciones={TIPOS}
            onValueChange={setTipo}
            className="h-11 w-full"
          />
        </Field>

        <Field
          label="Potrero"
          htmlFor="conteo-potrero"
          hint="Opcional: sirve si contás potrero por potrero."
        >
          <Select
            id="conteo-potrero"
            value={potreroId}
            placeholder="Sin asignar"
            opciones={[
              { value: "", label: "Sin asignar" },
              ...potreros.map((p) => ({ value: p.id, label: p.nombre })),
            ]}
            onValueChange={setPotreroId}
            className="h-11 w-full"
          />
        </Field>
      </div>

      <div className="border-border overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[30rem]">
          <thead>
            <tr className="border-border bg-surface border-b">
              <th className="text-label text-text-muted px-4 py-2.5 text-left uppercase">
                Categoría
              </th>
              <th className="text-label text-text-muted px-4 py-2.5 text-right uppercase">
                Cabezas
              </th>
              <th className="text-label text-text-muted px-4 py-2.5 text-right uppercase">
                Peso prom. (kg)
              </th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {categorias.map((c) => (
              <tr key={c.id}>
                <td className="text-body-sm text-text-primary px-4 py-2">
                  {c.nombre}
                </td>
                <td className="px-4 py-2">
                  <Input
                    type="number"
                    step="1"
                    inputMode="numeric"
                    aria-label={`Cabezas de ${c.nombre}`}
                    value={filas[c.id]?.cabezas ?? ""}
                    onChange={(e) => editar(c.id, { cabezas: e.target.value })}
                    className="text-right"
                  />
                </td>
                <td className="px-4 py-2">
                  <Input
                    type="number"
                    step="0.1"
                    inputMode="decimal"
                    aria-label={`Peso promedio de ${c.nombre}`}
                    placeholder={
                      c.pesoPromedioKg ? String(c.pesoPromedioKg) : "—"
                    }
                    value={filas[c.id]?.peso ?? ""}
                    onChange={(e) => editar(c.id, { peso: e.target.value })}
                    className="text-right"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-border bg-surface flex flex-wrap items-baseline justify-between gap-3 rounded-lg border px-4 py-3">
        <span className="text-body-sm text-text-secondary">
          {cargadas.length} categorías cargadas
        </span>
        <span data-numeric className="text-body-sm text-text-primary">
          {formatHead(cabezas)} cabezas ·{" "}
          {formatKg(kilos, { unit: false, decimals: 0 })} kg
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <BotonGuardar
          etiqueta="Guardar el conteo"
          deshabilitado={cargadas.length === 0}
          ayuda="Reemplaza lo que hubiera cargado con esta misma fecha."
          onGuardar={async () => {
            const r = await guardarConteo(
              fecha,
              tipo as "apertura" | "conteo" | "cierre",
              cargadas.map((c) => ({
                categoriaId: c.id,
                potreroId: potreroId || null,
                cabezas: Number(c.fila.cabezas),
                pesoPromedio: c.fila.peso ? Number(c.fila.peso) : null,
              })),
            );
            if ("ok" in r) onGuardado?.();
            return r;
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            setFilas(
              Object.fromEntries(
                categorias.map((c) => [
                  c.id,
                  { categoriaId: c.id, cabezas: "", peso: "" },
                ]),
              ),
            )
          }
        >
          Limpiar
        </Button>
      </div>
    </div>
  );
}
