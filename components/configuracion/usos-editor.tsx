"use client";

import { useState } from "react";
import { RiAddLine, RiDeleteBinLine } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { DatePicker } from "@/components/primitives/date-picker";
import { Input } from "@/components/primitives/input";
import { Select } from "@/components/primitives/select";
import { BotonGuardar } from "@/components/configuracion/guardar";
import {
  guardarReceptividadDeCampo,
  guardarUsos,
} from "@/app/(app)/configuracion/acciones";
import { superficieGanaderaHoy } from "@/lib/superficie";
import { formatHead } from "@/lib/format";

/**
 * Para qué se usó cada campo, y desde cuándo.
 *
 * Es historial y no un atributo del campo, y la diferencia no es teórica: acá
 * se decidía mal el denominador de TODO indicador agronómico. El sistema venía
 * dividiendo kilos y equivalentes vaca por las 1.810 ha de los dos campos con
 * Don Pancho alquilado —- los valores reales eran casi el doble.
 *
 * Un tramo abierto (sin "hasta") es el uso de hoy. Cuando un campo cambia de
 * uso, se cierra el tramo anterior y se abre uno nuevo: así el ejercicio en el
 * que ocurrió el cambio puede ponderar por días en vez de elegir una de las dos
 * respuestas y equivocarse la mitad del año.
 */

const USOS = [
  { value: "ganadero", label: "Ganadero" },
  { value: "arrendado", label: "Alquilado (con canon)" },
  { value: "arrendado_sin_canon", label: "Alquilado sin canon" },
];

type Fila = {
  id: string;
  establecimientoId: string;
  campo: string;
  desde: string;
  hasta: string | null;
  uso: string;
  superficieHa: number;
  canonUsdHa: number | null;
};

export function UsosEditor({
  campos,
  inicial,
}: {
  campos: { id: string; nombre: string; hectareas: number | null }[];
  inicial: Fila[];
}) {
  const [filas, setFilas] = useState<Fila[]>(inicial);

  const editar = (id: string, cambios: Partial<Fila>) =>
    setFilas(filas.map((f) => (f.id === id ? { ...f, ...cambios } : f)));

  const ganaderas = superficieGanaderaHoy(
    filas.map((f) => ({
      establecimientoId: f.establecimientoId,
      campo: f.campo,
      desde: f.desde,
      hasta: f.hasta,
      uso: f.uso as "ganadero" | "arrendado" | "arrendado_sin_canon",
      superficieHa: f.superficieHa,
      canonUsdHa: f.canonUsdHa,
    })),
  );
  const totales = campos.reduce((a, c) => a + (c.hectareas ?? 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="border-border overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[46rem]">
          <thead>
            <tr className="border-border bg-surface border-b">
              {[
                "Campo",
                "Desde",
                "Hasta",
                "Uso",
                "Hectáreas",
                "Canon USD/ha",
                "",
              ].map((h, i) => (
                <th
                  key={h || i}
                  className="text-label text-text-muted px-3 py-2.5 text-left uppercase"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {filas.map((f) => (
              <tr key={f.id}>
                <td className="px-3 py-2">
                  <Select
                    value={f.establecimientoId}
                    aria-label="Campo"
                    placeholder="Elegí el campo"
                    opciones={campos.map((c) => ({
                      value: c.id,
                      label: c.nombre,
                    }))}
                    onValueChange={(v) =>
                      editar(f.id, {
                        establecimientoId: v,
                        campo: campos.find((c) => c.id === v)?.nombre ?? "",
                      })
                    }
                    className="h-11 w-40"
                  />
                </td>
                <td className="px-3 py-2">
                  <DatePicker
                    value={f.desde}
                    aria-label="Desde"
                    onChange={(iso) => editar(f.id, { desde: iso })}
                  />
                </td>
                <td className="px-3 py-2">
                  <DatePicker
                    value={f.hasta ?? ""}
                    aria-label="Hasta"
                    onChange={(iso) => editar(f.id, { hasta: iso || null })}
                  />
                </td>
                <td className="px-3 py-2">
                  <Select
                    value={f.uso}
                    aria-label="Uso"
                    placeholder="Uso"
                    opciones={USOS}
                    onValueChange={(v) => editar(f.id, { uso: v })}
                    className="h-11 w-48"
                  />
                </td>
                <td className="px-3 py-2">
                  <Input
                    type="number"
                    step="1"
                    inputMode="decimal"
                    aria-label="Hectáreas"
                    value={f.superficieHa}
                    onChange={(e) =>
                      editar(f.id, { superficieHa: Number(e.target.value) })
                    }
                    className="w-28 text-right"
                  />
                </td>
                <td className="px-3 py-2">
                  <Input
                    type="number"
                    step="1"
                    inputMode="decimal"
                    aria-label="Canon por hectárea"
                    placeholder={f.uso === "ganadero" ? "—" : "0"}
                    value={f.canonUsdHa ?? ""}
                    onChange={(e) =>
                      editar(f.id, {
                        canonUsdHa:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    className="w-28 text-right"
                  />
                </td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    aria-label={`Quitar el tramo de ${f.campo}`}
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

      <div className="border-border bg-surface flex flex-wrap items-baseline justify-between gap-3 rounded-lg border px-4 py-3">
        <span className="text-body-sm text-text-secondary">
          Hoy:{" "}
          <strong className="text-text-primary">
            {formatHead(ganaderas)} ha ganaderas
          </strong>{" "}
          de {formatHead(totales)} ha propias
        </span>
        <span className="text-caption text-text-muted">
          Lo agronómico divide por las ganaderas; el capital, por las propias.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setFilas([
              ...filas,
              {
                id: `nuevo-${Date.now()}`,
                establecimientoId: campos[0]?.id ?? "",
                campo: campos[0]?.nombre ?? "",
                desde: new Date().toISOString().slice(0, 10),
                hasta: null,
                uso: "ganadero",
                superficieHa: campos[0]?.hectareas ?? 0,
                canonUsdHa: null,
              },
            ])
          }
        >
          <RiAddLine size={16} aria-hidden />
          Agregar tramo
        </Button>
      </div>

      <BotonGuardar
        ayuda="De acá sale el denominador de kg/ha, EV/ha y margen por hectárea."
        onGuardar={() =>
          guardarUsos(
            filas.map((f) => ({
              id: /^[0-9a-f-]{36}$/i.test(f.id) ? f.id : undefined,
              establecimientoId: f.establecimientoId,
              desde: f.desde,
              hasta: f.hasta,
              uso: f.uso,
              superficieHa: f.superficieHa,
              canonUsdHa: f.canonUsdHa,
            })),
          )
        }
      />
    </div>
  );
}

/**
 * Cuántos equivalentes vaca por hectárea aguanta cada campo.
 *
 * Un parámetro por establecimiento, no por potrero: dos campos de calidad
 * distinta no se pueden promediar a ciegas, pero abrirlo potrero por potrero es
 * pedir un dato que después nadie mantiene.
 *
 * Con esto, la carga deja de ser un número suelto: pasa a ser "usás el X% de lo
 * que el campo aguanta", que con 1,63 EV/ha es el indicador de riesgo más
 * importante del módulo.
 */
export function ReceptividadPorCampo({
  campos,
}: {
  campos: { id: string; nombre: string; receptividadEvHa: number | null }[];
}) {
  const [valores, setValores] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(campos.map((c) => [c.id, c.receptividadEvHa])),
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {campos.map((c) => (
          <div key={c.id} className="border-border rounded-lg border p-4">
            <p className="text-body-sm text-text-primary mb-2 font-medium">
              {c.nombre}
            </p>
            <Input
              type="number"
              step="0.05"
              inputMode="decimal"
              aria-label={`Receptividad de ${c.nombre}`}
              placeholder="EV/ha"
              value={valores[c.id] ?? ""}
              onChange={(e) =>
                setValores((v) => ({
                  ...v,
                  [c.id]: e.target.value === "" ? null : Number(e.target.value),
                }))
              }
            />
          </div>
        ))}
      </div>

      <BotonGuardar
        ayuda="Sin este número, la carga animal no se puede juzgar."
        onGuardar={async () => {
          for (const c of campos) {
            const r = await guardarReceptividadDeCampo(c.id, valores[c.id]);
            if ("error" in r) return r;
          }
          return { ok: true as const };
        }}
      />
    </div>
  );
}
