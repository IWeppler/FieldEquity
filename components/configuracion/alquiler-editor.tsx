"use client";

import { useState } from "react";

import { DatePicker } from "@/components/primitives/date-picker";
import { Field, Input } from "@/components/primitives/input";
import { Select } from "@/components/primitives/select";
import { BotonGuardar } from "@/components/configuracion/guardar";
import {
  guardarCobro,
  guardarContrato,
  guardarFuentePrecio,
} from "@/app/(app)/configuracion/acciones";
import type { Cobro, Contrato } from "@/lib/datos/alquiler";
import { formatDate, formatKg, formatUSD } from "@/lib/format";

/**
 * El contrato de alquiler y sus cobros.
 *
 * El canon no es un importe: son kilos de mercadería por hectárea, valuados al
 * precio de cada cobro. Un contrato así y uno en pesos fijos son dos activos
 * distintos, y el sistema tiene que poder distinguirlos.
 *
 * Cada cobro se carga con el precio del maíz de ESE día y su fuente. Queda
 * congelado: revaluar un cobro viejo con el precio de hoy es inventar plata que
 * nunca entró. Y los dos cobros del año se muestran por separado —- pueden caer
 * a precios muy distintos, que es exactamente el riesgo del contrato.
 */

const CULTIVOS = [
  { value: "maiz", label: "Maíz" },
  { value: "soja", label: "Soja" },
  { value: "trigo", label: "Trigo" },
  { value: "novillo", label: "Novillo" },
];

const FUENTES = [
  { value: "Rosario", label: "Bolsa de Rosario" },
  { value: "Matba", label: "Matba Rofex" },
];

const UNIDADES = [
  { value: "tn", label: "por tonelada" },
  { value: "kg", label: "por kilo" },
];

export function ContratoEditor({
  contrato,
  campos,
  fuentePorDefecto,
}: {
  contrato: Contrato | null;
  campos: { id: string; nombre: string; hectareas: number | null }[];
  fuentePorDefecto: string;
}) {
  const [establecimientoId, setCampo] = useState(
    contrato?.establecimientoId ?? campos[0]?.id ?? "",
  );
  const [kgPorHa, setKgPorHa] = useState(contrato?.kgPorHa ?? 300);
  const [cultivo, setCultivo] = useState(contrato?.cultivo ?? "maiz");
  const [hectareas, setHectareas] = useState(contrato?.hectareas ?? 0);
  const [desde, setDesde] = useState(contrato?.vigenciaDesde ?? "");
  const [hasta, setHasta] = useState(contrato?.vigenciaHasta ?? "");
  const [meses, setMeses] = useState(
    (contrato?.mesesDeCobro ?? [4, 10]).join(", "),
  );
  const [fuente, setFuente] = useState(
    contrato?.fuentePrecio ?? fuentePorDefecto,
  );

  const kgPorAnio = kgPorHa * hectareas;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Campo" htmlFor="contrato-campo">
          <Select
            id="contrato-campo"
            value={establecimientoId}
            placeholder="Elegí el campo"
            opciones={campos.map((c) => ({ value: c.id, label: c.nombre }))}
            onValueChange={setCampo}
            className="h-11 w-full"
          />
        </Field>

        <Field
          label="Kilos por hectárea"
          htmlFor="contrato-kg"
          hint="Por año. El canon sigue al precio de la mercadería."
        >
          <Input
            id="contrato-kg"
            type="number"
            step="10"
            inputMode="decimal"
            value={kgPorHa}
            onChange={(e) => setKgPorHa(Number(e.target.value))}
          />
        </Field>

        <Field label="Mercadería" htmlFor="contrato-cultivo">
          <Select
            id="contrato-cultivo"
            value={cultivo}
            placeholder="Elegí la mercadería"
            opciones={CULTIVOS}
            onValueChange={setCultivo}
            className="h-11 w-full"
          />
        </Field>

        <Field label="Hectáreas alquiladas" htmlFor="contrato-ha">
          <Input
            id="contrato-ha"
            type="number"
            step="1"
            inputMode="decimal"
            value={hectareas}
            onChange={(e) => setHectareas(Number(e.target.value))}
          />
        </Field>

        <Field label="Vigencia desde" htmlFor="contrato-desde">
          <DatePicker id="contrato-desde" value={desde} onChange={setDesde} />
        </Field>

        <Field
          label="Vigencia hasta"
          htmlFor="contrato-hasta"
          hint="Vacío = vigente."
        >
          <DatePicker id="contrato-hasta" value={hasta} onChange={setHasta} />
        </Field>

        <Field
          label="Meses de cobro"
          htmlFor="contrato-meses"
          hint="Números separados por coma: 4, 10 = abril y octubre."
        >
          <Input
            id="contrato-meses"
            value={meses}
            onChange={(e) => setMeses(e.target.value)}
          />
        </Field>

        <Field
          label="Fuente del precio"
          htmlFor="contrato-fuente"
          hint="Rosario y Matba no dan el mismo número."
        >
          <Select
            id="contrato-fuente"
            value={fuente}
            placeholder="Elegí la fuente"
            opciones={FUENTES}
            onValueChange={setFuente}
            className="h-11 w-full"
          />
        </Field>
      </div>

      <p className="text-body-sm text-text-secondary">
        {kgPorAnio > 0 ? (
          <>
            El contrato fija{" "}
            <strong className="font-semibold">
              {formatKg(kgPorAnio, { unit: false, decimals: 0 })} kg de{" "}
              {cultivo}
            </strong>{" "}
            por año. Cuánto es en plata depende del precio de cada cobro: por
            eso no hay un importe acá.
          </>
        ) : (
          "Cargá kilos por hectárea y superficie para ver el canon en kilos."
        )}
      </p>

      <BotonGuardar
        ayuda="El canon en plata sale de los cobros, no de acá."
        onGuardar={async () => {
          const r = await guardarFuentePrecio(fuente);
          if ("error" in r) return r;
          return guardarContrato({
            id: contrato?.id,
            establecimientoId,
            kgPorHa,
            cultivo,
            hectareas,
            vigenciaDesde: desde,
            vigenciaHasta: hasta || null,
            mesesDeCobro: meses
              .split(",")
              .map((m) => Number(m.trim()))
              .filter((m) => m >= 1 && m <= 12),
            fuentePrecio: fuente,
          });
        }}
      />
    </div>
  );
}

/**
 * Cargar un cobro del alquiler.
 *
 * Se pide el precio de la mercadería del día y su fuente, y se guardan
 * congelados junto con el importe. Ese es el mismo criterio que la moneda: el
 * dato se explica con lo que valía cuando ocurrió, no con lo que vale hoy.
 */
export function CobrosEditor({
  contrato,
  cobros,
  fuentePorDefecto,
}: {
  contrato: Contrato | null;
  cobros: Cobro[];
  fuentePorDefecto: string;
}) {
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [kg, setKg] = useState(contrato ? contrato.kgPorAnio / 2 : 0);
  const [precio, setPrecio] = useState(0);
  const [unidad, setUnidad] = useState("tn");
  const [fuente, setFuente] = useState(
    contrato?.fuentePrecio ?? fuentePorDefecto,
  );
  const [moneda, setMoneda] = useState<"ARS" | "USD">("ARS");

  // El importe sale de kilos por precio: no se escribe a mano, así no puede
  // haber un cobro cuyo total no cierre con su propio precio.
  const monto = unidad === "tn" ? (kg / 1000) * precio : kg * precio;

  if (!contrato) {
    return (
      <p className="text-body-sm text-text-secondary">
        Primero cargá el contrato: un cobro sin contrato no se puede valuar por
        hectárea.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Fecha del cobro" htmlFor="cobro-fecha">
          <DatePicker id="cobro-fecha" value={fecha} onChange={setFecha} />
        </Field>

        <Field
          label="Kilos"
          htmlFor="cobro-kg"
          hint={`El contrato fija ${formatKg(contrato.kgPorAnio, { unit: false, decimals: 0 })} kg al año.`}
        >
          <Input
            id="cobro-kg"
            type="number"
            step="100"
            inputMode="decimal"
            value={kg}
            onChange={(e) => setKg(Number(e.target.value))}
          />
        </Field>

        <Field
          label="Precio de la mercadería"
          htmlFor="cobro-precio"
          hint="El de ESE día. Queda congelado con el cobro."
        >
          <Input
            id="cobro-precio"
            type="number"
            step="0.01"
            inputMode="decimal"
            value={precio}
            onChange={(e) => setPrecio(Number(e.target.value))}
          />
        </Field>

        <Field label="Unidad" htmlFor="cobro-unidad">
          <Select
            id="cobro-unidad"
            value={unidad}
            placeholder="Unidad"
            opciones={UNIDADES}
            onValueChange={setUnidad}
            className="h-11 w-full"
          />
        </Field>

        <Field label="Moneda del cobro" htmlFor="cobro-moneda">
          <Select
            id="cobro-moneda"
            value={moneda}
            placeholder="Moneda"
            opciones={[
              { value: "ARS", label: "Pesos" },
              { value: "USD", label: "Dólares" },
            ]}
            onValueChange={(v) => setMoneda(v as "ARS" | "USD")}
            className="h-11 w-full"
          />
        </Field>

        <Field label="Fuente del precio" htmlFor="cobro-fuente">
          <Select
            id="cobro-fuente"
            value={fuente}
            placeholder="Fuente"
            opciones={FUENTES}
            onValueChange={setFuente}
            className="h-11 w-full"
          />
        </Field>
      </div>

      <p className="text-body-sm text-text-secondary">
        {monto > 0 ? (
          <>
            Este cobro son{" "}
            <strong className="font-semibold">
              {moneda === "ARS" ? "$" : "USD"}{" "}
              {monto.toLocaleString("es-AR", { maximumFractionDigits: 0 })}
            </strong>
            . Si viene en pesos, se convierte con la cotización del día del
            cobro y ese tipo de cambio queda guardado.
          </>
        ) : (
          "Cargá kilos y precio para ver el importe."
        )}
      </p>

      <BotonGuardar
        etiqueta="Guardar el cobro"
        deshabilitado={monto <= 0}
        onGuardar={() =>
          guardarCobro({
            contratoId: contrato.id,
            fecha,
            kgTotales: kg,
            precioCommodity: precio,
            unidadPrecio: unidad,
            fuentePrecio: fuente,
            monto,
            moneda,
            cultivo: contrato.cultivo,
          })
        }
      />

      {cobros.length > 0 && (
        <div className="border-border divide-border divide-y rounded-lg border">
          {cobros.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-2.5"
            >
              <span className="text-body-sm text-text-secondary">
                {formatDate(c.fecha)} ·{" "}
                {formatKg(c.kgTotales, { unit: false, decimals: 0 })} kg a{" "}
                {c.precioCommodity.toLocaleString("es-AR")}/{c.unidadPrecio} ·{" "}
                {c.fuentePrecio}
              </span>
              <span
                data-numeric
                className="text-body-sm text-text-primary font-semibold"
              >
                {c.montoUsd !== null ? formatUSD(c.montoUsd) : "—"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
