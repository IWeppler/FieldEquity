"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RiRefreshLine } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { formatDate } from "@/lib/format";
import { elegirFuenteDeConversion } from "@/app/(app)/configuracion/acciones";
import { cn } from "@/lib/utils";

/**
 * Las cotizaciones guardadas y el botón para traerlas de dolarapi.com.
 *
 * Están el oficial y el blue, pero solo uno convierte —- el que está marcado.
 * Mostrar el otro no es adorno: cuando alguien discuta un resultado en dólares,
 * la primera pregunta va a ser "¿a qué dólar?", y la respuesta tiene que estar
 * en la misma pantalla que el número.
 */

export type CotizacionGuardada = {
  fuente: string;
  valor_ars_usd: number;
  compra: number | null;
  fecha: string;
  actualizado_at: string | null;
};

export function TipoCambioPanel({
  cotizaciones,
  fuente,
  puedeActualizar,
}: {
  cotizaciones: CotizacionGuardada[];
  /** La casa con la que convierte hoy el establecimiento. */
  fuente: string;
  puedeActualizar: boolean;
}) {
  const router = useRouter();
  const [enCurso, iniciar] = useTransition();
  const [mensaje, setMensaje] = useState<string | null>(null);

  function actualizar() {
    iniciar(async () => {
      setMensaje(null);
      const r = await fetch("/api/tipo-cambio", { method: "POST" });
      const cuerpo = await r.json();

      if (!r.ok) {
        setMensaje(cuerpo.error ?? "No se pudo actualizar.");
        return;
      }

      setMensaje(`Se actualizaron ${cuerpo.guardadas} cotizaciones.`);
      router.refresh();
    });
  }

  function elegir(casa: string) {
    if (!puedeActualizar || casa === fuente) return;
    iniciar(async () => {
      setMensaje(null);
      const r = await elegirFuenteDeConversion(casa);
      if ("error" in r) {
        setMensaje(r.error);
        return;
      }
      setMensaje(`Ahora el sistema convierte con el ${casa}.`);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {cotizaciones.length === 0 ? (
        <p className="text-body-sm text-text-secondary">
          Todavía no hay ninguna cotización guardada. Hasta que la traigas, las
          cifras en dólares no se pueden calcular.
        </p>
      ) : (
        <ul className="border-border divide-border divide-y rounded-lg border">
          {cotizaciones.map((c) => {
            const convierte = c.fuente === fuente;
            return (
              <li key={c.fuente}>
                {/* La fila entera elige: el criterio se cambia donde se lee la
                    cotización, no en otra pantalla. */}
                <button
                  type="button"
                  onClick={() => elegir(c.fuente)}
                  disabled={!puedeActualizar || enCurso}
                  aria-pressed={convierte}
                  className={cn(
                    "flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 text-left transition-colors",
                    convierte && "bg-accent-soft/15",
                    puedeActualizar && !convierte && "hover:bg-surface",
                    !puedeActualizar && "cursor-default",
                  )}
                >
                  <div className="flex items-baseline gap-2">
                    <span className="text-body-sm text-text-primary capitalize">
                      {c.fuente}
                    </span>
                    {convierte ? (
                      <span className="text-caption text-accent-text">
                        convierte el sistema
                      </span>
                    ) : (
                      puedeActualizar && (
                        <span className="text-caption text-text-muted">
                          usar esta
                        </span>
                      )
                    )}
                  </div>
                  <div className="text-body-sm text-text-primary">
                    <span data-numeric>
                      {Number(c.valor_ars_usd).toLocaleString("es-AR")}
                    </span>{" "}
                    <span className="text-text-muted">
                      ARS/USD · {formatDate(c.fecha)}
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={actualizar}
          disabled={!puedeActualizar || enCurso}
        >
          <RiRefreshLine size={16} aria-hidden />
          {enCurso ? "Consultando…" : "Actualizar desde dolarapi.com"}
        </Button>
        {mensaje && (
          <p className="text-body-sm text-text-secondary">{mensaje}</p>
        )}
      </div>

      <p className="text-caption text-text-muted">
        Se guarda la punta vendedora del oficial y del blue. Hoy el sistema
        convierte con el <strong className="font-semibold">{fuente}</strong>, y
        ese criterio cambia toda cifra en dólares: un patrimonio de esta
        magnitud valuado a una punta o a la otra difiere muchísimo. Lo ya
        cargado no se recalcula —- cada operación guarda a qué dólar se
        convirtió el día que se cargó.
      </p>
    </div>
  );
}
