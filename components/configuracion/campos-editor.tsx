"use client";

import { useRef, useState } from "react";
import { RiAddLine, RiDeleteBinLine } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { BotonGuardar } from "@/components/configuracion/guardar";
import { guardarCampos } from "@/app/(app)/configuracion/acciones";
import { DatePicker } from "@/components/primitives/date-picker";
import { Input } from "@/components/primitives/input";
import {
  hectareasArrendadas,
  hectareasGanaderas,
  hectareasPropias,
  rentaAnual,
  retornoDelArrendamiento,
  valorDeLosCampos,
} from "@/lib/campos";
import type { Campo } from "@/lib/dominio";
import { useMoneda } from "@/components/moneda/moneda-provider";
import { formatHead, formatMoneda, formatPercent } from "@/lib/format";

/**
 * Los campos, con la parte que está dada en alquiler.
 *
 * Es la pantalla más sensible del sistema. El capital en tierra sale de acá y
 * contra él se mide TODO retorno: 890 ha a 900 y 920 a 400 dan USD 1.169.000, y
 * equivocarse en un valor por hectárea mueve el retorno del ejercicio más que
 * un año entero de gestión.
 *
 * Las hectáreas alquiladas no se restan del capital —- son del dueño igual —-
 * pero sí de la superficie ganadera. Por eso el resumen muestra los dos
 * números juntos: mirar uno solo lleva a conclusiones opuestas.
 */

/** Un campo declara superficie total y cuánto de eso está alquilado. */
function ganaderas(c: Campo): number {
  return Math.max(0, (c.hectareas ?? 0) - c.hectareasArrendadas);
}

export function CamposEditor({ inicial }: { inicial: Campo[] }) {
  // La tasación se carga en USD/ha —- así se tasa la tierra —- pero los totales
  // se leen en la moneda de la barra, como el resto del sistema.
  const { moneda, aMostrar } = useMoneda();
  const dinero = (valorUSD: number) => formatMoneda(aMostrar(valorUSD), moneda);

  const [campos, setCampos] = useState<Campo[]>(inicial);
  const proximoId = useRef(inicial.length);

  function editar(id: string, cambios: Partial<Campo>) {
    setCampos((cs) => cs.map((c) => (c.id === id ? { ...c, ...cambios } : c)));
  }

  function agregar() {
    const id = `campo-${proximoId.current++}`;
    setCampos((cs) => [
      ...cs,
      {
        id,
        nombre: "",
        ubicacion: null,
        hectareas: null,
        hectareasArrendadas: 0,
        rentaPorHectarea: null,
        valorPorHectarea: null,
        tasadoAl: null,
      },
    ]);
  }

  const capital = valorDeLosCampos(campos);
  const propias = hectareasPropias(campos);
  const alquiladas = hectareasArrendadas(campos);
  const renta = rentaAnual(campos);
  const retornoRenta = retornoDelArrendamiento(campos);
  const sinSuperficie = campos.filter((c) => !c.hectareas);
  const seArrendaDeMas = campos.filter(
    (c) => c.hectareas !== null && c.hectareasArrendadas > c.hectareas,
  );

  const numero = (valor: number | null) => (valor === null ? "" : valor);
  const aNumeroONull = (v: string) => (v === "" ? null : Number(v));

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {campos.map((c) => (
          <li
            key={c.id}
            className="border-border bg-background rounded-lg border p-4"
          >
            <div className="mb-3 flex items-start gap-2">
              <Input
                value={c.nombre}
                aria-label="Nombre del campo"
                placeholder="Nombre del campo"
                onChange={(e) => editar(c.id, { nombre: e.target.value })}
                aria-invalid={c.nombre.trim() === "" || undefined}
                className="h-11 flex-1 px-3"
              />
              <Button
                variant="ghost"
                size="icon"
                className="text-text-muted hover:text-danger-foreground size-11 shrink-0"
                aria-label={`Eliminar ${c.nombre || "campo"}`}
                onClick={() =>
                  setCampos((cs) => cs.filter((x) => x.id !== c.id))
                }
              >
                <RiDeleteBinLine size={18} aria-hidden />
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <label className="flex flex-col gap-1.5">
                <span className="text-label text-text-secondary uppercase">
                  Hectáreas
                </span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={numero(c.hectareas)}
                  aria-label="Hectáreas del campo"
                  onChange={(e) =>
                    editar(c.id, { hectareas: aNumeroONull(e.target.value) })
                  }
                  className="h-11 px-3 text-right"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label text-text-secondary uppercase">
                  Dadas en alquiler
                </span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={c.hectareasArrendadas}
                  aria-label="Hectáreas dadas en alquiler"
                  aria-invalid={
                    (c.hectareas !== null &&
                      c.hectareasArrendadas > c.hectareas) ||
                    undefined
                  }
                  onChange={(e) =>
                    editar(c.id, {
                      hectareasArrendadas: Number(e.target.value || 0),
                    })
                  }
                  className="h-11 px-3 text-right"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label text-text-secondary uppercase">
                  Renta USD/ha año
                </span>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  value={numero(c.rentaPorHectarea)}
                  aria-label="Renta por hectárea y por año"
                  onChange={(e) =>
                    editar(c.id, {
                      rentaPorHectarea: aNumeroONull(e.target.value),
                    })
                  }
                  className="h-11 px-3 text-right"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label text-text-secondary uppercase">
                  USD por hectárea
                </span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={numero(c.valorPorHectarea)}
                  aria-label="Valor por hectárea en USD"
                  onChange={(e) =>
                    editar(c.id, {
                      valorPorHectarea: aNumeroONull(e.target.value),
                    })
                  }
                  className="h-11 px-3 text-right"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label text-text-secondary uppercase">
                  Tasado al
                </span>
                <DatePicker
                  size="sm"
                  aria-label="Fecha de la tasación"
                  value={c.tasadoAl ?? ""}
                  onChange={(iso) => editar(c.id, { tasadoAl: iso })}
                  className="h-11"
                />
              </label>
            </div>

            <p className="text-body-sm text-text-muted mt-3">
              Capital: {dinero((c.hectareas ?? 0) * (c.valorPorHectarea ?? 0))}
              {" · "}
              {formatHead(ganaderas(c))} ha para hacienda
              {c.hectareasArrendadas > 0 && (
                <>
                  {" · "}
                  {formatHead(c.hectareasArrendadas)} ha alquiladas rinden{" "}
                  {dinero(c.hectareasArrendadas * (c.rentaPorHectarea ?? 0))} al
                  año
                </>
              )}
            </p>
          </li>
        ))}
      </ul>

      <div>
        <Button variant="outline" size="sm" onClick={agregar}>
          <RiAddLine size={16} aria-hidden />
          Agregar campo
        </Button>
      </div>

      {/* -------------------------------------------------------- el resumen */}
      <div className="border-border bg-surface/50 grid gap-4 rounded-lg border p-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-label text-text-muted uppercase">
            Capital en tierra
          </p>
          <p className="text-h2 text-text-primary" data-numeric>
            {dinero(capital)}
          </p>
          <p className="text-caption text-text-muted">
            Incluye lo alquilado: sigue siendo tuyo
          </p>
        </div>
        <div>
          <p className="text-label text-text-muted uppercase">
            Superficie propia
          </p>
          <p className="text-h2 text-text-primary" data-numeric>
            {formatHead(propias)} ha
          </p>
          <p className="text-caption text-text-muted">{campos.length} campos</p>
        </div>
        <div>
          <p className="text-label text-text-muted uppercase">Para hacienda</p>
          <p className="text-h2 text-text-primary" data-numeric>
            {formatHead(hectareasGanaderas(campos))} ha
          </p>
          <p className="text-caption text-text-muted">
            {formatHead(alquiladas)} ha dadas en alquiler
          </p>
        </div>
        <div>
          <p className="text-label text-text-muted uppercase">Renta anual</p>
          <p className="text-h2 text-text-primary" data-numeric>
            {dinero(renta)}
          </p>
          <p className="text-caption text-text-muted">
            {retornoRenta === null
              ? "Rinde aparte del resultado ganadero"
              : `${formatPercent(retornoRenta)} sobre el capital alquilado`}
          </p>
        </div>
      </div>

      {seArrendaDeMas.length > 0 && (
        <p className="text-body-sm text-danger-foreground">
          {seArrendaDeMas.map((c) => c.nombre || "Un campo").join(", ")}: hay
          más hectáreas alquiladas que hectáreas del campo.
        </p>
      )}

      <BotonGuardar
        ayuda="De acá sale el capital contra el que se mide todo retorno."
        onGuardar={() =>
          guardarCampos(
            campos.map((c) => ({
              id: /^[0-9a-f-]{36}$/i.test(c.id) ? c.id : undefined,
              nombre: c.nombre,
              ubicacion: c.ubicacion,
              hectareas: c.hectareas,
              hectareasArrendadas: c.hectareasArrendadas,
              rentaPorHectarea: c.rentaPorHectarea,
              valorPorHectarea: c.valorPorHectarea,
              tasadoAl: c.tasadoAl,
            })),
          )
        }
      />

      {sinSuperficie.length > 0 && (
        <p className="text-body-sm text-text-secondary">
          Falta la superficie de{" "}
          {sinSuperficie.map((c) => c.nombre || "un campo").join(", ")}. Hasta
          que esté, las cifras por hectárea salen más altas de lo real.
        </p>
      )}
    </div>
  );
}
