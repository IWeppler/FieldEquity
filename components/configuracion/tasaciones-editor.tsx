"use client";

import { useState } from "react";
import { RiAddLine, RiDeleteBinLine } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { DatePicker } from "@/components/primitives/date-picker";
import { Field, Input } from "@/components/primitives/input";
import { Select } from "@/components/primitives/select";
import { BotonGuardar } from "@/components/configuracion/guardar";
import {
  guardarEjercicios,
  guardarMesDeInicio,
  guardarTasaciones,
} from "@/app/(app)/configuracion/acciones";
import { formatDate, formatHead, formatUSD } from "@/lib/format";

/**
 * Las tasaciones de la tierra: por campo y con fecha.
 *
 * Es el parámetro más sensible del sistema y era el peor modelado: un solo
 * valor por campo, sin historia. Con eso, la apreciación de un ejercicio de
 * 2023 se calculaba con el precio de hoy —- que es la diferencia entre medir
 * gestión y medir el mercado inmobiliario.
 *
 * Ahora cada tasación es un hecho con fecha, y el capital de apertura de cada
 * ejercicio sale de la que estaba vigente ese día.
 */

const esDeLaBase = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

type Fila = {
  id: string;
  establecimientoId: string;
  campo: string;
  fecha: string;
  valorPorHectarea: number;
  fuente: string | null;
};

export function TasacionesEditor({
  campos,
  inicial,
}: {
  campos: { id: string; nombre: string; hectareas: number | null }[];
  inicial: Fila[];
}) {
  const [filas, setFilas] = useState<Fila[]>(inicial);

  const editar = (id: string, cambios: Partial<Fila>) =>
    setFilas(filas.map((f) => (f.id === id ? { ...f, ...cambios } : f)));

  // Lo que vale la tierra hoy: por campo, la tasación más reciente.
  const hoy = new Date().toISOString().slice(0, 10);
  const total = campos.reduce((suma, campo) => {
    const vigente = filas
      .filter((f) => f.establecimientoId === campo.id && f.fecha <= hoy)
      .sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0];
    return suma + (vigente?.valorPorHectarea ?? 0) * (campo.hectareas ?? 0);
  }, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="border-border overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[38rem]">
          <thead>
            <tr className="border-border bg-surface border-b">
              {["Campo", "Fecha", "USD por hectárea", "Fuente", ""].map(
                (h, i) => (
                  <th
                    key={h || i}
                    className="text-label text-text-muted px-3 py-2.5 text-left uppercase"
                  >
                    {h}
                  </th>
                ),
              )}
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
                    className="h-11 w-44"
                  />
                </td>
                <td className="px-3 py-2">
                  <DatePicker
                    value={f.fecha}
                    aria-label="Fecha de la tasación"
                    onChange={(iso) => editar(f.id, { fecha: iso })}
                  />
                </td>
                <td className="px-3 py-2">
                  <Input
                    type="number"
                    step="10"
                    inputMode="decimal"
                    aria-label="Valor por hectárea"
                    value={f.valorPorHectarea}
                    onChange={(e) =>
                      editar(f.id, {
                        valorPorHectarea: Number(e.target.value),
                      })
                    }
                    className="w-32 text-right"
                  />
                </td>
                <td className="px-3 py-2">
                  <Input
                    aria-label="Fuente de la tasación"
                    placeholder="Inmobiliaria, CREA…"
                    value={f.fuente ?? ""}
                    onChange={(e) => editar(f.id, { fuente: e.target.value })}
                    className="w-40"
                  />
                </td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    aria-label={`Quitar la tasación de ${f.campo} del ${formatDate(f.fecha)}`}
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
          Con las tasaciones vigentes, la tierra vale{" "}
          <strong className="text-text-primary">{formatUSD(total)}</strong>
        </span>
        <span className="text-caption text-text-muted">
          {formatHead(campos.reduce((a, c) => a + (c.hectareas ?? 0), 0))} ha
          propias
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
                id: `nueva-${Date.now()}`,
                establecimientoId: campos[0]?.id ?? "",
                campo: campos[0]?.nombre ?? "",
                fecha: hoy,
                valorPorHectarea: 0,
                fuente: null,
              },
            ])
          }
        >
          <RiAddLine size={16} aria-hidden />
          Agregar tasación
        </Button>
      </div>

      <BotonGuardar
        ayuda="De acá sale el capital contra el que se mide todo retorno."
        onGuardar={() =>
          guardarTasaciones(
            filas.map((f) => ({
              id: esDeLaBase(f.id) ? f.id : undefined,
              establecimientoId: f.establecimientoId,
              fecha: f.fecha,
              valorPorHectarea: f.valorPorHectarea,
              fuente: f.fuente || null,
            })),
          )
        }
      />
    </div>
  );
}

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
].map((nombre, i) => ({ value: String(i + 1), label: nombre }));

/**
 * El calendario del negocio: con qué mes abre el ejercicio y las fechas de cada
 * uno.
 *
 * Julio a junio es lo habitual en ganadería, pero estaba escrito en el código.
 * Un establecimiento que cierra en otro mes tenía todas las fechas mal y
 * ninguna forma de arreglarlo desde la pantalla.
 */
export function EjerciciosEditor({
  ejercicios,
  mesDeInicio,
}: {
  ejercicios: {
    etiqueta: string;
    desde: string;
    hasta: string;
    cerradoAl: string | null;
  }[];
  mesDeInicio: number;
}) {
  const [filas, setFilas] = useState(ejercicios);
  const [mes, setMes] = useState(String(mesDeInicio));

  const editar = (etiqueta: string, cambios: Partial<(typeof filas)[number]>) =>
    setFilas(
      filas.map((f) => (f.etiqueta === etiqueta ? { ...f, ...cambios } : f)),
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="max-w-xs">
        <Field
          label="El ejercicio abre en"
          htmlFor="mes-inicio"
          hint="Define a qué campaña pertenece cada fecha que se carga."
        >
          <Select
            id="mes-inicio"
            value={mes}
            placeholder="Elegí el mes"
            opciones={MESES}
            onValueChange={setMes}
            className="h-11 w-full"
          />
        </Field>
      </div>

      <div className="border-border overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[34rem]">
          <thead>
            <tr className="border-border bg-surface border-b">
              {["Ejercicio", "Desde", "Hasta", "Cerrado al"].map((h) => (
                <th
                  key={h}
                  className="text-label text-text-muted px-3 py-2.5 text-left uppercase"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {filas.map((f) => (
              <tr key={f.etiqueta}>
                <td className="text-body-sm text-text-primary px-3 py-2 font-medium">
                  {f.etiqueta}
                </td>
                <td className="px-3 py-2">
                  <DatePicker
                    value={f.desde}
                    aria-label={`Inicio de ${f.etiqueta}`}
                    onChange={(iso) => editar(f.etiqueta, { desde: iso })}
                  />
                </td>
                <td className="px-3 py-2">
                  <DatePicker
                    value={f.hasta}
                    aria-label={`Fin de ${f.etiqueta}`}
                    onChange={(iso) => editar(f.etiqueta, { hasta: iso })}
                  />
                </td>
                <td className="px-3 py-2">
                  <DatePicker
                    value={f.cerradoAl ?? ""}
                    aria-label={`Último dato cargado de ${f.etiqueta}`}
                    onChange={(iso) =>
                      editar(f.etiqueta, { cerradoAl: iso || null })
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <BotonGuardar
        ayuda="Las fechas deciden qué operación cae en qué campaña."
        onGuardar={async () => {
          const r = await guardarMesDeInicio(Number(mes));
          if ("error" in r) return r;
          return guardarEjercicios(filas);
        }}
      />
    </div>
  );
}
