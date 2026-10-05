"use client";

import { useState } from "react";

import { Field, Input } from "@/components/primitives/input";
import { Select } from "@/components/primitives/select";
import { BotonGuardar } from "@/components/configuracion/guardar";
import {
  guardarApertura,
  guardarReceptividad,
} from "@/app/(app)/configuracion/acciones";
import { formatPercent } from "@/lib/format";

/**
 * Con qué capital abre cada ejercicio.
 *
 * Es la pieza que le falta al retorno para ser real:
 *
 *   - Sin la **tasación de la tierra al abrir**, la apreciación del campo se
 *     mezcla con lo que rindió la gestión. Son dos cosas distintas y un
 *     inversor las separa siempre: una la cobrás por tener el activo, la otra
 *     por administrarlo bien.
 *   - Sin la **valuación del ganado al abrir** no hay variación de hacienda, que
 *     en un campo de cría es la mitad del resultado: se vende poco y se retiene
 *     mucho.
 *
 * Se carga por ejercicio y en dólares, que es la unidad en la que se comparan
 * dos campañas separadas por una devaluación.
 */
export function AperturaEditor({
  ejercicios,
}: {
  ejercicios: {
    etiqueta: string;
    valorCampoInicial: number | null;
    haciendaInicial: number | null;
  }[];
}) {
  const [etiqueta, setEtiqueta] = useState(ejercicios[0]?.etiqueta ?? "");
  const elegido = ejercicios.find((e) => e.etiqueta === etiqueta);

  const [campo, setCampo] = useState<number | null>(
    elegido?.valorCampoInicial ?? null,
  );
  const [hacienda, setHacienda] = useState<number | null>(
    elegido?.haciendaInicial ?? null,
  );

  function elegir(nueva: string) {
    setEtiqueta(nueva);
    const e = ejercicios.find((x) => x.etiqueta === nueva);
    setCampo(e?.valorCampoInicial ?? null);
    setHacienda(e?.haciendaInicial ?? null);
  }

  const numero = (v: string) => (v === "" ? null : Number(v));
  const capital = (campo ?? 0) + (hacienda ?? 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Ejercicio" htmlFor="apertura-ejercicio">
          <Select
            id="apertura-ejercicio"
            value={etiqueta}
            placeholder="Elegí el ejercicio"
            onValueChange={elegir}
            opciones={ejercicios.map((e) => ({
              value: e.etiqueta,
              label: e.etiqueta,
            }))}
            className="h-11 w-full"
          />
        </Field>

        <Field
          label="Tierra al abrir"
          htmlFor="apertura-campo"
          hint="USD, a la tasación de ese momento."
        >
          <Input
            id="apertura-campo"
            type="number"
            step="1000"
            inputMode="decimal"
            value={campo ?? ""}
            onChange={(e) => setCampo(numero(e.target.value))}
          />
        </Field>

        <Field
          label="Hacienda al abrir"
          htmlFor="apertura-hacienda"
          hint="USD. Complementa el conteo de apertura."
        >
          <Input
            id="apertura-hacienda"
            type="number"
            step="1000"
            inputMode="decimal"
            value={hacienda ?? ""}
            onChange={(e) => setHacienda(numero(e.target.value))}
          />
        </Field>
      </div>

      <p className="text-body-sm text-text-secondary">
        {capital > 0 ? (
          <>
            El ejercicio {etiqueta} abre con un capital de{" "}
            <strong className="font-semibold">
              USD {capital.toLocaleString("es-AR")}
            </strong>
            . Contra ese número se mide el retorno.
          </>
        ) : (
          "Sin capital de apertura, el retorno del ejercicio se calcula contra un valor supuesto."
        )}
      </p>

      <BotonGuardar
        onGuardar={() => guardarApertura(etiqueta, campo, hacienda)}
        ayuda="Contra este capital se mide el retorno del ejercicio."
      />
    </div>
  );
}

/**
 * Cuántos equivalentes vaca por hectárea sostiene el campo.
 *
 * Un número para todo el establecimiento, no por potrero. Con eso, "0,83 EV/ha"
 * deja de ser un dato suelto y pasa a ser "se usa el 83% de lo que aguanta",
 * que es la lectura que sirve para decidir si sobra o falta pasto.
 */
export function ReceptividadEditor({
  inicial,
  cargaActual,
}: {
  inicial: number | null;
  /** EV/ha que hay hoy, para mostrar el uso en vivo. */
  cargaActual: number;
}) {
  const [receptividad, setReceptividad] = useState<number | null>(inicial);
  const uso =
    receptividad && receptividad > 0 ? cargaActual / receptividad : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="max-w-xs">
        <Field
          label="Receptividad del campo"
          htmlFor="receptividad"
          hint="Equivalentes vaca por hectárea que sostiene, en un año normal."
        >
          <Input
            id="receptividad"
            type="number"
            step="0.05"
            inputMode="decimal"
            value={receptividad ?? ""}
            onChange={(e) =>
              setReceptividad(
                e.target.value === "" ? null : Number(e.target.value),
              )
            }
          />
        </Field>
      </div>

      <p className="text-body-sm text-text-secondary">
        {uso !== null ? (
          <>
            Con {cargaActual.toFixed(2)} EV/ha de carga, el campo está usando{" "}
            <strong className="font-semibold">{formatPercent(uso, 0)}</strong>{" "}
            de lo que aguanta.
            {uso > 1
              ? " Está sobrecargado: eso se paga en estado corporal y en preñez."
              : uso < 0.7
                ? " Sobra pasto: hay capacidad ociosa."
                : ""}
          </>
        ) : (
          "Sin receptividad cargada, la carga animal es un número sin referencia."
        )}
      </p>

      <BotonGuardar onGuardar={() => guardarReceptividad(receptividad)} />
    </div>
  );
}
