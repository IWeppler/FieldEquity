"use client";

import { useRef, useState, useTransition } from "react";
import {
  RiAlertLine,
  RiCheckLine,
  RiDownloadLine,
  RiUploadCloud2Line,
} from "@remixicon/react";

import {
  confirmarImportacion,
  revertirImportacion,
} from "@/app/(app)/importar/acciones";
import { Button } from "@/components/primitives/button";
import { DataTable, type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { generarCSV, parsearCSV, type FilaCSV } from "@/lib/importacion/csv";
import {
  PLANTILLAS,
  csvDePlantilla,
  plantillaDe,
  validarFilas,
  type Catalogos,
  type FilaValidada,
  type TipoImportacion,
} from "@/lib/importacion/plantillas";
import { guardarNotaEjercicio } from "@/lib/acciones/nota-ejercicio";
import { ejercicioDe } from "@/lib/ejercicio";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Bajar la plantilla, llenarla, subirla, mirar la vista previa y confirmar.
 *
 * La vista previa no es un lujo: cuanto más calcula el sistema, más duele un
 * dato mal mapeado. Si la reconciliación avisa "faltan 7 cabezas" y en realidad
 * falla porque una categoría venía escrita distinto, se pierde la confianza del
 * Administrador en la primera semana. Por eso nada se escribe hasta que él vio
 * fila por fila qué entra, y por eso cada lote se puede revertir entero.
 */

export type Lote = {
  id: string;
  tipo: string;
  archivo: string;
  filas: number;
  estado: string;
  created_at: string;
  revertida_at: string | null;
};

export type EjercicioConNota = { etiqueta: string; nota: string | null };

export function HubImportacion({
  mesDeInicio = 7,
  catalogos,
  ejercicios,
  lotes,
  puedeImportar,
}: {
  /** Con qué mes abre el ejercicio. Sale de Configuración. */
  mesDeInicio?: number;
  catalogos: Catalogos;
  ejercicios: EjercicioConNota[];
  lotes: Lote[];
  puedeImportar: boolean;
}) {
  const [tipo, setTipo] = useState<TipoImportacion>("ventas");
  const [archivo, setArchivo] = useState<string | null>(null);
  const [filas, setFilas] = useState<FilaValidada[]>([]);
  const [faltantes, setFaltantes] = useState<string[]>([]);
  const [mensaje, setMensaje] = useState<{
    tono: "ok" | "error";
    texto: string;
  } | null>(null);
  const [nota, setNota] = useState("");
  /**
   * En qué moneda vienen los importes del archivo.
   *
   * Lo declara quien sube la planilla y no lo adivina el sistema: una planilla
   * de 2022 en pesos y una de 2026 en dólares se ven iguales, y adivinar por la
   * magnitud del número es como se arruina una serie de cinco años.
   */
  const [monedaPlanilla, setMonedaPlanilla] = useState<"ARS" | "USD">("ARS");
  const [enCurso, iniciar] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const plantilla = plantillaDe(tipo);
  const conError = filas.filter((f) => f.errores.length > 0);
  const listas = filas.length - conError.length;

  // A qué ejercicio pertenece lo que se está subiendo. Sale de las fechas del
  // archivo, no de un selector: el que carga ya lo dijo al escribir las fechas.
  const ejercicioDelArchivo = (() => {
    const etiquetas = new Set(
      filas
        .map((f) => ejercicioDe(f.valores.fecha ?? "", mesDeInicio))
        .filter(Boolean),
    );
    return etiquetas.size === 1 ? [...etiquetas][0] : null;
  })();

  /** Las plantillas que traen importes. Preñez y destete son cabezas y kilos. */
  const llevaPlata = ["ventas", "compras", "gastos"].includes(tipo);

  const notaGuardada =
    ejercicios.find((e) => e.etiqueta === ejercicioDelArchivo)?.nota ?? "";

  function limpiar() {
    setArchivo(null);
    setFilas([]);
    setNota("");
    setFaltantes([]);
    if (inputRef.current) inputRef.current.value = "";
  }

  function elegirTipo(nuevo: TipoImportacion) {
    setTipo(nuevo);
    // Las columnas cambian: una previa de ventas no significa nada en gastos.
    limpiar();
    setMensaje(null);
  }

  function descargarPlantilla() {
    const { encabezados, ejemplo } = csvDePlantilla(plantilla);
    const csv = generarCSV(encabezados, [ejemplo]);
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = plantilla.archivo;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function alSubir(file: File | undefined) {
    if (!file) return;
    setMensaje(null);
    const texto = await file.text();
    const { encabezados, filas: crudas } = parsearCSV(texto);

    const esperadas = plantilla.columnas.map((c) => c.header);
    setFaltantes(esperadas.filter((h) => !encabezados.includes(h)));

    const validadas = validarFilas(plantilla, crudas, catalogos);
    setArchivo(file.name);
    setFilas(validadas);

    // Si el ejercicio ya tiene nota, se arranca de lo escrito: la carga de un
    // segundo archivo del mismo año no puede borrar lo que se explicó antes.
    const etiquetas = new Set(
      validadas
        .map((f) => ejercicioDe(f.valores.fecha ?? "", mesDeInicio))
        .filter(Boolean),
    );
    const unica = etiquetas.size === 1 ? [...etiquetas][0] : null;
    setNota(
      (unica && ejercicios.find((e) => e.etiqueta === unica)?.nota) || "",
    );
  }

  function confirmar() {
    iniciar(async () => {
      const r = await confirmarImportacion(
        tipo,
        archivo ?? "sin-nombre.csv",
        filas.map((f) => f.valores) as FilaCSV[],
        monedaPlanilla,
      );
      if (r.ok) {
        // La nota va junto con los datos que explica: pedirla después, en otra
        // pantalla, es pedirla cuando ya nadie se acuerda.
        if (ejercicioDelArchivo && nota.trim() !== notaGuardada.trim()) {
          await guardarNotaEjercicio(ejercicioDelArchivo, nota);
        }
        setMensaje({
          tono: "ok",
          texto: `Entraron ${r.filas} filas. El lote se puede revertir entero desde el historial.`,
        });
        limpiar();
      } else {
        setMensaje({ tono: "error", texto: r.error });
      }
    });
  }

  function revertir(id: string) {
    iniciar(async () => {
      const r = await revertirImportacion(id);
      setMensaje(
        r.ok
          ? { tono: "ok", texto: `Se revirtieron ${r.borradas} filas.` }
          : { tono: "error", texto: r.error ?? "No se pudo revertir." },
      );
    });
  }

  const columnasPreview: Column<FilaValidada>[] = [
    {
      key: "linea",
      header: "Fila",
      primary: true,
      cell: (f) => (
        <span data-numeric className="text-text-muted">
          {f.linea}
        </span>
      ),
    },
    ...plantilla.columnas.map<Column<FilaValidada>>((c) => ({
      key: c.header,
      header: c.header,
      cell: (f) => f.valores[c.header] || "—",
    })),
    {
      key: "estado",
      header: "Estado",
      fullWidth: true,
      cell: (f) =>
        f.errores.length === 0 ? (
          <span className="text-success-foreground text-body-sm inline-flex items-center gap-1">
            <RiCheckLine size={15} aria-hidden />
            Entra
          </span>
        ) : (
          <span className="text-danger-foreground text-body-sm inline-flex items-start gap-1">
            <RiAlertLine size={15} aria-hidden className="mt-0.5 shrink-0" />
            {f.errores.join(" ")}
          </span>
        ),
    },
  ];

  const columnasLotes: Column<Lote>[] = [
    {
      key: "archivo",
      header: "Archivo",
      primary: true,
      cell: (l) => l.archivo,
    },
    { key: "tipo", header: "Planilla", cell: (l) => l.tipo },
    {
      key: "fecha",
      header: "Importado",
      cell: (l) => formatDate(l.created_at.slice(0, 10)),
    },
    {
      key: "filas",
      header: "Filas",
      numeric: true,
      cell: (l) => <span data-numeric>{l.filas}</span>,
    },
    {
      key: "estado",
      header: "Estado",
      fullWidth: true,
      cell: (l) =>
        l.estado === "revertida" ? (
          <span className="text-text-muted text-body-sm">
            Revertida
            {l.revertida_at
              ? ` el ${formatDate(l.revertida_at.slice(0, 10))}`
              : ""}
          </span>
        ) : puedeImportar ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={enCurso}
            onClick={() => revertir(l.id)}
            className="text-text-secondary hover:text-danger-foreground -ml-4"
          >
            Revertir lote
          </Button>
        ) : (
          <span className="text-text-muted text-body-sm">Confirmada</span>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* -------------------------------------------------- elegir plantilla */}
      <section>
        <h2 className="text-h2 text-text-primary mb-1">Qué vas a subir</h2>
        <p className="text-body-sm text-text-secondary mb-4">
          {plantilla.descripcion}
        </p>

        <ul className="mb-5 flex flex-wrap gap-2">
          {PLANTILLAS.map((p) => (
            <li key={p.tipo}>
              <button
                type="button"
                onClick={() => elegirTipo(p.tipo)}
                aria-pressed={p.tipo === tipo}
                className={cn(
                  "rounded-pill text-body-sm border px-4 py-2",
                  p.tipo === tipo
                    ? "border-accent-text bg-accent-soft/20 text-text-primary"
                    : "border-border bg-surface text-text-secondary hover:text-text-primary",
                )}
              >
                {p.titulo}
              </button>
            </li>
          ))}
        </ul>

        <div className="border-border bg-surface/50 flex flex-col gap-4 rounded-lg border p-5">
          <div>
            <p className="text-label text-text-muted mb-2 uppercase">
              Columnas de la planilla
            </p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {plantilla.columnas.map((c) => (
                <li key={c.header} className="text-body-sm text-text-primary">
                  <span data-numeric>{c.header}</span>
                  {c.opcional && (
                    <span className="text-text-muted"> (opcional)</span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={descargarPlantilla}>
              <RiDownloadLine size={16} aria-hidden />
              Descargar plantilla vacía
            </Button>

            <Button
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={!puedeImportar}
            >
              <RiUploadCloud2Line size={16} aria-hidden />
              Elegir archivo
            </Button>

            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => alSubir(e.target.files?.[0])}
            />
          </div>

          {!puedeImportar && (
            <p className="text-body-sm text-text-muted">
              Tu usuario solo tiene lectura: podés mirar el historial, pero no
              importar.
            </p>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------ vista previa */}
      {archivo && (
        <section>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-h2 text-text-primary">
              Vista previa · {archivo}
            </h2>
            <p className="text-body-sm text-text-secondary">
              {listas} filas entran
              {conError.length > 0 && (
                <span className="text-danger-foreground">
                  {" "}
                  · {conError.length} con errores
                </span>
              )}
            </p>
          </div>

          {faltantes.length > 0 && (
            <p className="border-border text-body-sm text-danger-foreground mb-3 rounded-md border border-dashed p-3">
              Al archivo le faltan columnas: {faltantes.join(", ")}. Bajá la
              plantilla vacía y copiá los datos ahí.
            </p>
          )}

          {filas.length === 0 ? (
            <EmptyState
              icon={RiUploadCloud2Line}
              title="El archivo no trae filas"
              hint="Fijate que la primera línea sean los encabezados y que abajo haya datos."
            />
          ) : (
            <div className="flex flex-col gap-3">
              <DataTable
                columns={columnasPreview}
                rows={filas.slice(0, 50)}
                rowKey={(f) => String(f.linea)}
              />
              {filas.length > 50 && (
                <p className="text-body-sm text-text-muted">
                  Se muestran las primeras 50 de {filas.length} filas. Se
                  importan todas.
                </p>
              )}

              {ejercicioDelArchivo && (
                <div className="border-border bg-surface/50 flex flex-col gap-2 rounded-lg border p-4">
                  <label
                    htmlFor="nota-carga"
                    className="text-label text-text-secondary uppercase"
                  >
                    Qué pasó en {ejercicioDelArchivo}
                  </label>
                  <p className="text-body-sm text-text-muted">
                    Opcional, dos líneas. Una campaña rara sin explicación se
                    lee como error de carga desde el otro lado.
                  </p>
                  <textarea
                    id="nota-carga"
                    rows={2}
                    maxLength={600}
                    value={nota}
                    onChange={(e) => setNota(e.target.value)}
                    placeholder="Ej.: las inundaciones de marzo obligaron a vender terneros y vacas antes de tiempo."
                    className="border-border bg-background text-body-sm text-text-primary placeholder:text-text-muted focus-visible:border-accent-text w-full rounded-md border px-3 py-2 focus-visible:outline-none"
                  />
                </div>
              )}

              {/* Se pregunta ANTES de confirmar y al lado del botón: es el
                  último dato que falta y el único que no se puede corregir
                  después sin volver a importar todo. */}
              {llevaPlata && (
                <div className="border-border bg-surface flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border px-4 py-3">
                  <span className="text-body-sm text-text-primary font-medium">
                    Los importes de esta planilla están en
                  </span>
                  <div
                    role="group"
                    aria-label="Moneda de la planilla"
                    className="border-border bg-background inline-flex items-center rounded-md border p-0.5"
                  >
                    {(["ARS", "USD"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMonedaPlanilla(m)}
                        aria-pressed={monedaPlanilla === m}
                        className={
                          monedaPlanilla === m
                            ? "text-caption bg-surface text-text-primary rounded-sm px-3 py-1 font-semibold"
                            : "text-caption text-text-muted hover:text-text-primary rounded-sm px-3 py-1"
                        }
                      >
                        {m === "ARS" ? "Pesos" : "Dólares"}
                      </button>
                    ))}
                  </div>
                  <p className="text-caption text-text-muted">
                    {monedaPlanilla === "ARS"
                      ? "Se guardan en pesos con la cotización del día: los dólares se derivan de ahí, no del cambio de hoy."
                      : "Se guardan en dólares, tal cual vienen."}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  size="field"
                  onClick={confirmar}
                  disabled={
                    !puedeImportar ||
                    enCurso ||
                    conError.length > 0 ||
                    faltantes.length > 0
                  }
                >
                  {enCurso ? "Importando…" : `Confirmar ${listas} filas`}
                </Button>
                <Button variant="ghost" size="field" onClick={limpiar}>
                  Descartar
                </Button>
                {conError.length > 0 && (
                  <p className="text-body-sm text-text-secondary">
                    Nada se importa hasta que no quede ninguna fila con errores.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {mensaje && (
        <p
          className={cn(
            "text-body-sm rounded-md border p-3",
            mensaje.tono === "ok"
              ? "border-border text-text-primary"
              : "border-danger-foreground/40 text-danger-foreground",
          )}
        >
          {mensaje.texto}
        </p>
      )}

      {/* --------------------------------------------------------- historial */}
      <section>
        <h2 className="text-h2 text-text-primary mb-1">Importaciones</h2>
        <p className="text-body-sm text-text-secondary mb-4">
          Revertir un lote borra todas las filas que entraron con él, y deja
          intacto lo que se cargó a mano.
        </p>

        {lotes.length === 0 ? (
          <EmptyState
            icon={RiUploadCloud2Line}
            title="Todavía no importaste ninguna planilla"
            hint="Empezá por bajar la plantilla de arriba y llenarla con los datos de un ejercicio."
          />
        ) : (
          <DataTable
            columns={columnasLotes}
            rows={lotes}
            rowKey={(l) => l.id}
          />
        )}
      </section>
    </div>
  );
}
