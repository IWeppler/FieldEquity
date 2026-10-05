"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RiCheckLine, RiErrorWarningLine } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { ajustarPorConteo } from "@/app/(app)/hacienda/acciones";
import type { Reconciliacion as Datos } from "@/lib/datos/existencias";
import { formatDate, formatHead, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * El conteo contra lo que dicen los movimientos.
 *
 * Es la primera cosa que mira cualquiera que audite un número de cabezas, y la
 * que ningún Excel muestra: en la planilla, el stock ES la suma de movimientos,
 * así que nunca puede diferir. Acá son dos fuentes distintas y la diferencia se
 * ve.
 *
 * Y esa diferencia no es ruido: es mortandad no cargada, terneros que nadie
 * anotó, una venta sin registrar. Cerrarla con un ajuste está bien —- lo que no
 * está bien es que desaparezca sola.
 */
export function Reconciliacion({ datos }: { datos: Datos }) {
  const router = useRouter();
  const [enCurso, iniciar] = useTransition();
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  const conDiferencia = datos.filas.filter((f) => f.diferencia !== 0);
  const cierra = conDiferencia.length === 0;

  function ajustar() {
    iniciar(async () => {
      const r = await ajustarPorConteo(datos.hasta);
      setMensaje("error" in r ? r.error : "Diferencias ajustadas.");
      setConfirmando(false);
      if (!("error" in r)) router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        className={cn(
          "flex flex-wrap items-start gap-3 rounded-lg border px-4 py-3",
          cierra
            ? "border-border bg-surface"
            : "border-border bg-debt text-debt-foreground",
        )}
      >
        {cierra ? (
          <RiCheckLine
            size={18}
            className="text-accent-text mt-0.5"
            aria-hidden
          />
        ) : (
          <RiErrorWarningLine size={18} className="mt-0.5" aria-hidden />
        )}
        <div className="min-w-0">
          <p
            className={cn(
              "text-body-sm font-medium",
              cierra ? "text-text-primary" : "text-debt-foreground",
            )}
          >
            {cierra
              ? "El conteo cierra con los movimientos."
              : `Faltan explicar ${formatHead(Math.abs(datos.diferencia))} cabezas en ${conDiferencia.length} ${conDiferencia.length === 1 ? "categoría" : "categorías"}.`}
          </p>
          <p
            className={cn(
              "text-caption mt-0.5",
              cierra ? "text-text-muted" : "text-debt-foreground/80",
            )}
          >
            Contado {formatHead(datos.totalContado)} contra{" "}
            {formatHead(datos.totalTeorico)} teóricas
            {datos.desvio !== 0 &&
              ` · ${formatPercent(datos.desvio, 1)}`} ·{" "}
            {datos.desde
              ? `desde el conteo del ${formatDate(datos.desde)}`
              : "sin conteo anterior: se mide contra todo lo cargado"}
          </p>
        </div>
      </div>

      <div className="border-border overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[48rem]">
          <thead>
            <tr className="border-border bg-surface border-b">
              {[
                "Categoría",
                "Inicial",
                "Nac.",
                "Compras",
                "Ventas",
                "Muertes",
                "Cambios cat.",
                "Ajustes",
                "Teórico",
                "Contado",
                "Diferencia",
              ].map((h, i) => (
                <th
                  key={h}
                  className={cn(
                    "text-label text-text-muted px-3 py-2.5 uppercase",
                    i === 0 ? "text-left" : "text-right",
                  )}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {datos.filas.map((f) => (
              <tr key={f.categoria}>
                <td className="text-body-sm text-text-primary px-3 py-2">
                  {f.categoria}
                </td>
                {[
                  f.inicial,
                  f.nacimientos,
                  f.compras,
                  f.ventas,
                  f.muertes,
                  f.cambios,
                  f.ajustes,
                  f.teorico,
                  f.contado,
                ].map((v, i) => (
                  <td
                    key={i}
                    data-numeric
                    className="text-body-sm text-text-secondary px-3 py-2 text-right"
                  >
                    {v === 0 ? "—" : formatHead(v)}
                  </td>
                ))}
                <td
                  data-numeric
                  className={cn(
                    "px-3 py-2 text-right text-body-sm font-semibold",
                    f.diferencia === 0
                      ? "text-text-muted"
                      : "text-danger-foreground",
                  )}
                >
                  {f.diferencia === 0
                    ? "—"
                    : `${f.diferencia > 0 ? "+" : "−"}${formatHead(Math.abs(f.diferencia))}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* El ajuste no toca el conteo: escribe un movimiento por cada
          diferencia, con su explicación, en el libro donde alguien lo va a
          buscar dentro de tres años. Pide confirmación porque es el último
          recurso: primero hay que buscar qué explica la diferencia. */}
      {!cierra && !confirmando && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmando(true)}
            disabled={enCurso}
          >
            Cerrar la diferencia con un ajuste
          </Button>
          <p className="text-caption text-text-muted">
            Último recurso: primero conviene buscar qué explica la diferencia.
          </p>
        </div>
      )}

      {!cierra && confirmando && (
        <div className="border-border bg-surface flex flex-col gap-3 rounded-lg border px-4 py-3">
          <p className="text-body-sm text-text-primary font-medium">
            ¿Qué hace el ajuste?
          </p>
          <p className="text-body-sm text-text-secondary">
            Crea un movimiento por categoría, con la fecha del conteo, para que
            los movimientos den lo mismo que se contó. El conteo no cambia. Sirve
            cuando la diferencia ya se explicó o no hay forma de explicarla.
          </p>
          <p className="text-body-sm text-text-secondary">
            Antes de ajustar, revisá si la diferencia es otra cosa y cargala como
            corresponde: terneros que nacieron, animales que murieron, terneros
            que pasaron a novillitos o vaquillonas que pasaron a vacas. Un
            ajuste esconde esos datos.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" onClick={ajustar} disabled={enCurso}>
              {enCurso
                ? "Ajustando…"
                : `Sí, ajustar ${conDiferencia.length} ${conDiferencia.length === 1 ? "categoría" : "categorías"}`}
            </Button>
            <button
              type="button"
              onClick={() => setConfirmando(false)}
              className="text-body-sm text-text-secondary hover:underline"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {mensaje && <p className="text-body-sm text-text-secondary">{mensaje}</p>}
    </div>
  );
}
