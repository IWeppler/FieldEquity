"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RiAddLine, RiCheckLine } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { Field, Input } from "@/components/primitives/input";
import {
  crearEvento,
  responderEvento,
  type TipoEvento,
} from "@/app/(app)/calendario/acciones";
import { ROTULO_TIPO } from "@/lib/calendario-rotulos";

/**
 * Cargar lo que pasó en el campo, aunque sea a medias.
 *
 * Nada es obligatorio salvo fecha y título. Si no se sabe la fecha exacta se
 * pone una aproximada y se marca "estimado"; si directamente no se sabe nada,
 * "pedir el dato" y se escribe la pregunta para Nicolás.
 */

const selectClase =
  "border-border bg-background text-body-sm focus-visible:border-accent-text h-11 w-full rounded-md border px-3 focus-visible:outline-none";

const TIPOS_CARGABLES: TipoEvento[] = [
  "destete",
  "tacto",
  "servicio",
  "sanidad",
  "pago",
  "compra",
  "otro",
];

export function NuevoEvento() {
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  const [estado, setEstado] = useState<"registrado" | "pedir_dato" | "estimado">(
    "registrado",
  );
  const router = useRouter();

  if (!abierto) {
    return (
      <Button type="button" size="sm" onClick={() => setAbierto(true)}>
        <RiAddLine size={16} aria-hidden />
        Agregar evento
      </Button>
    );
  }

  return (
    <form
      className="border-border bg-background flex w-full flex-col gap-4 rounded-lg border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setError(null);
        iniciar(async () => {
          const r = await crearEvento({
            fecha: String(f.get("fecha") ?? ""),
            tipo: String(f.get("tipo")) as TipoEvento,
            titulo: String(f.get("titulo") ?? ""),
            detalle: String(f.get("detalle") ?? ""),
            estado,
            pregunta: String(f.get("pregunta") ?? ""),
            campo: String(f.get("campo") ?? ""),
          });
          if ("error" in r) setError(r.error);
          else {
            setAbierto(false);
            router.refresh();
          }
        });
      }}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Fecha" htmlFor="ev-fecha" hint="Si no se sabe exacta, una aproximada.">
          <Input id="ev-fecha" name="fecha" type="date" required />
        </Field>
        <Field label="Qué fue" htmlFor="ev-tipo">
          <select id="ev-tipo" name="tipo" className={selectClase} defaultValue="destete">
            {TIPOS_CARGABLES.map((t) => (
              <option key={t} value={t}>
                {ROTULO_TIPO[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Campo" htmlFor="ev-campo" hint="Opcional.">
          <select id="ev-campo" name="campo" className={selectClase} defaultValue="La Medialuna">
            <option value="La Medialuna">La Medialuna</option>
            <option value="Don Pancho">Don Pancho</option>
            <option value="">Sin especificar</option>
          </select>
        </Field>
      </div>

      <Field label="Título" htmlFor="ev-titulo" hint="Corto: “Destete 2024”, “Vacunación aftosa”.">
        <Input id="ev-titulo" name="titulo" required />
      </Field>

      <Field label="Detalle" htmlFor="ev-detalle" hint="Lo que se sepa: cantidades, lote, quién lo hizo.">
        <textarea id="ev-detalle" name="detalle" rows={2} className={`${selectClase} h-auto py-2`} />
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-label text-text-muted mb-1 uppercase">Qué tan seguro es</legend>
        {(
          [
            ["registrado", "Confirmado", "Pasó y los datos son los que hay."],
            ["estimado", "Estimado", "Pasó, pero la fecha o los números son aproximados."],
            ["pedir_dato", "Pedir el dato", "No se sabe: queda como pregunta para Nicolás."],
          ] as const
        ).map(([v, l, h]) => (
          <label key={v} className="text-body-sm flex items-start gap-2">
            <input
              type="radio"
              name="estado"
              value={v}
              checked={estado === v}
              onChange={() => setEstado(v)}
              className="mt-1"
            />
            <span>
              <span className="text-text-primary font-medium">{l}</span>
              <span className="text-text-secondary"> · {h}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {estado !== "registrado" && (
        <Field label="Pregunta para Nicolás" htmlFor="ev-pregunta" hint="Lo que haría falta saber para completarlo.">
          <Input id="ev-pregunta" name="pregunta" />
        </Field>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={pendiente}>
          <RiCheckLine size={16} aria-hidden />
          Guardar
        </Button>
        <button
          type="button"
          onClick={() => setAbierto(false)}
          className="text-body-sm text-text-secondary hover:underline"
        >
          Cancelar
        </button>
        {error && <p className="text-caption text-danger-foreground">{error}</p>}
      </div>
    </form>
  );
}

/**
 * Anotar lo que contestó Nicolás. Para destetes y tactos ofrece los números;
 * todos opcionales: si trae solo la fecha, se guarda solo la fecha.
 */
export function ResponderEvento({
  id,
  tipo,
  fecha,
}: {
  id: string;
  tipo: string;
  fecha: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  const router = useRouter();

  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="text-body-sm text-accent-text hover:underline print:hidden"
      >
        Anotar lo que contestó
      </button>
    );
  }

  const num = (v: FormDataEntryValue | null) =>
    v === null || String(v).trim() === "" ? null : Number(v);

  return (
    <form
      className="flex flex-col gap-3 print:hidden"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setError(null);
        iniciar(async () => {
          const r = await responderEvento(id, String(f.get("respuesta") ?? ""), {
            fecha: String(f.get("fecha") ?? "") || undefined,
            revisadas: num(f.get("revisadas")),
            prenadas: num(f.get("prenadas")),
            terneros: num(f.get("terneros")),
            pesoPromedio: num(f.get("peso")),
          });
          if ("error" in r) setError(r.error);
          else {
            setAbierto(false);
            router.refresh();
          }
        });
      }}
    >
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Fecha real" htmlFor={`f-${id}`} hint="Si la sabe.">
          <Input id={`f-${id}`} name="fecha" type="date" defaultValue={fecha} />
        </Field>
        {tipo === "tacto" && (
          <>
            <Field label="Vacas revisadas" htmlFor={`r-${id}`}>
              <Input id={`r-${id}`} name="revisadas" type="number" min={0} />
            </Field>
            <Field label="Preñadas" htmlFor={`p-${id}`}>
              <Input id={`p-${id}`} name="prenadas" type="number" min={0} />
            </Field>
          </>
        )}
        {tipo === "destete" && (
          <>
            <Field label="Terneros destetados" htmlFor={`t-${id}`}>
              <Input id={`t-${id}`} name="terneros" type="number" min={0} />
            </Field>
            <Field label="Peso promedio (kg)" htmlFor={`k-${id}`}>
              <Input id={`k-${id}`} name="peso" type="number" min={0} step="0.1" />
            </Field>
          </>
        )}
      </div>
      <Field label="Lo que dijo" htmlFor={`a-${id}`}>
        <textarea
          id={`a-${id}`}
          name="respuesta"
          rows={2}
          className={`${selectClase} h-auto py-2`}
        />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={pendiente}>
          <RiCheckLine size={16} aria-hidden />
          Guardar
        </Button>
        <button
          type="button"
          onClick={() => setAbierto(false)}
          className="text-body-sm text-text-secondary hover:underline"
        >
          Cancelar
        </button>
        {error && <p className="text-caption text-danger-foreground">{error}</p>}
      </div>
    </form>
  );
}
