"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  RiCheckLine,
  RiPrinterLine,
  RiUploadCloud2Line,
} from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import {
  avisarDemora,
  marcarCuota,
  registrarArchivo,
  responderPregunta,
} from "@/app/(app)/operaciones/acciones";
import { estadoDeCuota } from "@/lib/cuotas";
import { crearClienteNavegador } from "@/lib/supabase/cliente";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Las partes del detalle de una venta que se tocan. El resto de la pantalla
 * es del servidor: se lee, se imprime y no cambia.
 */

export function BotonImprimir() {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => window.print()}
      className="print:hidden"
    >
      <RiPrinterLine size={16} aria-hidden />
      Imprimir
    </Button>
  );
}

const hoy = () => new Date().toISOString().slice(0, 10);

/**
 * Estado de una cuota, y lo que se puede hacer con ella.
 *
 * Lo normal no se carga: pasada la fecha y el margen de acreditación, la
 * cuota se da por cobrada sola. Lo que se carga es la excepción —- "no
 * entró"—-, y una demora siempre puede terminar en cobro.
 */
export function EstadoCuota({
  id,
  fecha,
  cobradoEl,
  demorada,
  demoradaNota,
  puedeEditar,
}: {
  id: string;
  fecha: string;
  cobradoEl: string | null;
  demorada: boolean;
  demoradaNota: string | null;
  puedeEditar: boolean;
}) {
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [avisando, setAvisando] = useState(false);
  const [nota, setNota] = useState("");
  const router = useRouter();
  const e = estadoDeCuota({ fecha, cobradoEl, demorada });

  function correr(accion: () => Promise<{ ok: true } | { error: string }>) {
    setError(null);
    iniciar(async () => {
      const r = await accion();
      if ("error" in r) setError(r.error);
      else {
        setAvisando(false);
        setNota("");
        router.refresh();
      }
    });
  }

  const chip =
    e.estado === "cobrada"
      ? {
          clase: e.asumida
            ? "bg-success/60 text-success-foreground"
            : "bg-success text-success-foreground",
          texto: e.asumida
            ? "Cobrada (asumida)"
            : `Cobrada el ${formatDate(cobradoEl!)}`,
        }
      : e.estado === "demorada"
        ? { clase: "bg-debt text-debt-foreground", texto: `Demorada · ${e.diasVencida} días` }
        : e.estado === "por_acreditar"
          ? {
              clase: "bg-warning text-warning-foreground",
              texto: `Por acreditar · se da por cobrada el ${formatDate(e.seAsumeEl!)}`,
            }
          : { clase: "bg-surface text-text-secondary", texto: "Por vencer" };

  const boton = (texto: string, onClick: () => void) => (
    <button
      type="button"
      disabled={pendiente}
      onClick={onClick}
      className="text-caption text-accent-text hover:underline disabled:opacity-50 print:hidden"
    >
      {texto}
    </button>
  );

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className={cn("text-caption rounded-sm px-2 py-1 font-medium", chip.clase)}>
          {chip.texto}
        </span>
        {puedeEditar && !avisando && (
          <>
            {(e.estado === "demorada" || e.estado === "por_acreditar") &&
              boton(e.estado === "demorada" ? "Ya se cobró" : "Confirmar cobro", () =>
                correr(() => marcarCuota(id, hoy())),
              )}
            {(e.estado === "por_acreditar" || (e.estado === "cobrada" && e.asumida)) &&
              boton("Avisar que no entró", () => setAvisando(true))}
            {e.estado === "cobrada" &&
              !e.asumida &&
              boton("Deshacer", () => correr(() => marcarCuota(id, null)))}
          </>
        )}
      </div>
      {demorada && demoradaNota && (
        <span className="text-caption text-debt-foreground">{demoradaNota}</span>
      )}
      {avisando && (
        <form
          className="flex w-full max-w-sm flex-col gap-2 print:hidden"
          onSubmit={(ev) => {
            ev.preventDefault();
            correr(() => avisarDemora(id, nota));
          }}
        >
          <input
            value={nota}
            onChange={(ev) => setNota(ev.target.value)}
            placeholder="Qué pasó (opcional): prórroga, cheque, etc."
            className="border-border bg-background text-body-sm focus-visible:border-accent-text h-9 w-full rounded-md border px-3 focus-visible:outline-none"
          />
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setAvisando(false)}
              className="text-caption text-text-secondary hover:underline"
            >
              Cancelar
            </button>
            <Button type="submit" size="sm" disabled={pendiente}>
              Marcar demorada
            </Button>
          </div>
        </form>
      )}
      {error && <span className="text-caption text-danger-foreground">{error}</span>}
    </div>
  );
}

/**
 * Sube la foto o el PDF del comprobante al bucket privado.
 *
 * Va directo del navegador a Storage: las fotos del celular pesan 3 o 4 MB y
 * no entran por una Server Action. La ruta es el número de liquidación, así un
 * segundo intento pisa el primero en vez de dejar dos copias.
 */
export function SubirComprobante({
  liquidacionId,
  numero,
  ruta: rutaEsperada,
}: {
  liquidacionId: string;
  numero: string;
  /** Ruta ya prevista para el papel. Si no hay, sale del número y la extensión. */
  ruta?: string | null;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<"quieto" | "subiendo">("quieto");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function subir(archivo: File) {
    setError(null);
    setEstado("subiendo");
    // Algunas fotos llegan sin extensión: si no tiene punto, no se adivina
    // por el nombre y se decide por el tipo del archivo.
    const ext = archivo.name.includes(".")
      ? archivo.name.split(".").pop()!.toLowerCase()
      : archivo.type === "application/pdf"
        ? "pdf"
        : "jpg";
    const ruta = rutaEsperada ?? `${numero}.${ext}`;
    const supabase = crearClienteNavegador();
    const { error: errorSubida } = await supabase.storage
      .from("comprobantes")
      .upload(ruta, archivo, { upsert: true, contentType: archivo.type });

    if (errorSubida) {
      setError(errorSubida.message);
      setEstado("quieto");
      return;
    }

    const r = await registrarArchivo(liquidacionId, ruta);
    if ("error" in r) setError(r.error);
    setEstado("quieto");
    router.refresh();
  }

  return (
    <div className="flex flex-col items-center gap-2 print:hidden">
      <input
        ref={input}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void subir(f);
        }}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={estado === "subiendo"}
        onClick={() => input.current?.click()}
      >
        <RiUploadCloud2Line size={16} aria-hidden />
        {estado === "subiendo" ? "Subiendo…" : "Adjuntar el comprobante"}
      </Button>
      {error && <p className="text-caption text-danger-foreground">{error}</p>}
    </div>
  );
}

/** Anota lo que contestó el campo y saca la pregunta de la lista de pendientes. */
export function ResponderPregunta({ liquidacionId }: { liquidacionId: string }) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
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
        Anotar la respuesta
      </button>
    );
  }

  return (
    <form
      className="flex flex-col gap-2 print:hidden"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        iniciar(async () => {
          const r = await responderPregunta(liquidacionId, texto);
          if ("error" in r) setError(r.error);
          else {
            setAbierto(false);
            setTexto("");
            router.refresh();
          }
        });
      }}
    >
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        rows={3}
        placeholder="Qué contestó Nicolás"
        className="border-border bg-background text-body-sm focus-visible:border-accent-text w-full rounded-md border px-3 py-2 focus-visible:outline-none"
      />
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={pendiente}>
          <RiCheckLine size={16} aria-hidden />
          Guardar respuesta
        </Button>
        <button
          type="button"
          onClick={() => setAbierto(false)}
          className="text-body-sm text-text-secondary hover:underline"
        >
          Cancelar
        </button>
      </div>
      {error && <p className="text-caption text-danger-foreground">{error}</p>}
    </form>
  );
}
