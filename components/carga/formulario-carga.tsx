"use client";

import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { DatePicker } from "@/components/primitives/date-picker";
import { Field, Input } from "@/components/primitives/input";
import { Select } from "@/components/primitives/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type Campo = {
  key: string;
  label: string;
  /** `opcion` necesita `opciones`; el resto son campos de texto. */
  tipo: "texto" | "numero" | "fecha" | "opcion";
  opciones?: { value: string; label: string }[];
  hint?: string;
  /** Vacío = error al guardar. Por defecto todos lo son. */
  opcional?: boolean;
  /** Paso del input numérico: "0.01" para precios, "1" para cabezas. */
  paso?: string;
  /** Valor con el que arranca el campo. */
  inicial?: string;
  /**
   * Media fila. Dos campos cortos seguidos comparten renglon en vez de ocupar
   * uno cada uno: cabezas y precio por kilo son dos numeros de cuatro digitos,
   * y a pantalla completa cada uno estiraba el formulario sin agregar nada.
   * En mobile siguen apilados: ahi el ancho no alcanza para dos.
   */
  medio?: boolean;
  /**
   * Solo en texto: valores que ya existen, para elegir sin reescribirlos.
   * "Frigorífico Rioplatense" y "Frig. Rioplatense" eran dos clientes
   * distintos; sugiriendo el nombre ya cargado, se escribe igual. Sigue
   * aceptando uno nuevo.
   */
  sugerencias?: readonly string[];
};

export type FormularioCargaProps = {
  /** Título del diálogo y texto del botón que lo abre. */
  titulo: string;
  descripcion?: string;
  campos: Campo[];
  /**
   * Se llama con los valores ya validados. Si devuelve un error, el diálogo
   * queda abierto con el mensaje y los datos cargados: perder lo escrito
   * porque la base dijo que no es la peor forma de enterarse.
   */
  onGuardar: (
    valores: Record<string, string>,
  ) => void | Promise<void | { error: string } | { ok: true }>;
  /** Clases del botón que abre el diálogo. */
  className?: string;
};

const vacios = (campos: Campo[]) =>
  Object.fromEntries(campos.map((c) => [c.key, c.inicial ?? ""]));

export function FormularioCarga({
  titulo,
  descripcion,
  campos,
  onGuardar,
  className,
}: FormularioCargaProps) {
  const [abierto, setAbierto] = useState(false);
  const [valores, setValores] = useState<Record<string, string>>(() =>
    vacios(campos),
  );
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  function validar(): Record<string, string> {
    const nuevos: Record<string, string> = {};
    for (const c of campos) {
      const v = (valores[c.key] ?? "").trim();
      if (c.opcional) continue;
      if (v === "") {
        nuevos[c.key] = "Falta completar este campo.";
        continue;
      }
      if (c.tipo === "numero" && !Number.isFinite(Number(v))) {
        nuevos[c.key] = "Tiene que ser un número.";
      }
    }
    return nuevos;
  }

  async function guardar() {
    const nuevos = validar();
    setErrores(nuevos);
    setErrorGeneral(null);
    if (Object.keys(nuevos).length > 0) return;

    setGuardando(true);
    const r = await onGuardar(valores);
    setGuardando(false);
    if (r && "error" in r) {
      setErrorGeneral(r.error);
      return;
    }
    setValores(vacios(campos));
    setErrores({});
    setAbierto(false);
  }

  function cerrar(open: boolean) {
    setAbierto(open);
    // Cerrar sin guardar descarta: volver y encontrar medio formulario cargado
    // de la vez anterior es peor que escribirlo de nuevo.
    if (!open) {
      setValores(vacios(campos));
      setErrores({});
      setErrorGeneral(null);
    }
  }

  return (
    <Dialog open={abierto} onOpenChange={cerrar}>
      <DialogTrigger render={<Button size="field" className={className} />}>
        {titulo}
      </DialogTrigger>

      <DialogContent className="border-border bg-background max-h-[85vh] overflow-y-auto rounded-lg border p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-h2 text-text-primary normal-case tracking-normal">
            {titulo}
          </DialogTitle>
          {descripcion && (
            <DialogDescription className="text-body-sm text-text-secondary">
              {descripcion}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {campos.map((c) => {
            const id = `campo-${c.key}`;
            const valor = valores[c.key] ?? "";
            const error = errores[c.key];
            return (
              <div
                key={c.key}
                className={c.medio ? undefined : "sm:col-span-2"}
              >
                <Field label={c.label} htmlFor={id} hint={c.hint} error={error}>
                  {c.tipo === "fecha" ? (
                    <DatePicker
                      id={id}
                      aria-label={c.label}
                      value={valor}
                      invalido={Boolean(error)}
                      onChange={(iso) =>
                        setValores((vs) => ({ ...vs, [c.key]: iso }))
                      }
                    />
                  ) : c.tipo === "opcion" ? (
                    <Select
                      id={id}
                      aria-label={c.label}
                      value={valor}
                      onValueChange={(v) =>
                        setValores((vs) => ({ ...vs, [c.key]: v }))
                      }
                      placeholder={`Elegí ${c.label.toLowerCase()}`}
                      opciones={c.opciones ?? []}
                      className="h-14 w-full md:h-11"
                    />
                  ) : (
                    <>
                    <Input
                      id={id}
                      list={c.sugerencias?.length ? `${id}-sugerencias` : undefined}
                      autoComplete={c.sugerencias?.length ? "off" : undefined}
                      type={c.tipo === "numero" ? "number" : "text"}
                      inputMode={c.tipo === "numero" ? "decimal" : undefined}
                      step={c.paso}
                      value={valor}
                      aria-invalid={error ? true : undefined}
                      onChange={(e) =>
                        setValores((vs) => ({ ...vs, [c.key]: e.target.value }))
                      }
                    />
                    {c.sugerencias?.length ? (
                      <datalist id={`${id}-sugerencias`}>
                        {c.sugerencias.map((s) => (
                          <option key={s} value={s} />
                        ))}
                      </datalist>
                    ) : null}
                    </>
                  )}
                </Field>
              </div>
            );
          })}
        </div>

        {errorGeneral && (
          <p className="text-body-sm text-danger-foreground">{errorGeneral}</p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" size="field" onClick={() => cerrar(false)}>
            Cancelar
          </Button>
          <Button size="field" onClick={guardar} disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
