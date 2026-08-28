"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/primitives/button";
import { cerrarEjercicio, cerrarTodos } from "@/app/(app)/ejercicios/acciones";
import type { CalculoCierre } from "@/lib/datos/cierre";
import { formatHead, formatPercent, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * El cierre de cada ejercicio, con la misma fórmula para todos.
 *
 * Este panel es la respuesta a un problema concreto: los retornos históricos
 * venían de otra época y otra definición, y convivían en la misma pantalla con
 * el retorno de hoy como si fueran comparables. Recalcularlos acá los vuelve
 * comparables —- o los deja marcados como incompletos, que también es una
 * respuesta, y bastante mejor que un número inventado.
 *
 * Por eso el resultado se escribe SOLO cuando el cálculo está completo. Si
 * falta la tasación de apertura o el conteo de cierre, la fila lo dice y el
 * casillero queda vacío.
 */
export function PanelCierre({ calculos }: { calculos: CalculoCierre[] }) {
  const router = useRouter();
  const [enCurso, iniciar] = useTransition();
  const [mensaje, setMensaje] = useState<string | null>(null);

  const correr = (fn: () => Promise<unknown>) =>
    iniciar(async () => {
      setMensaje(null);
      const r = (await fn()) as
        | { error: string }
        | { ok: true; faltantes?: string[]; incompletos?: string[] };

      if ("error" in r) {
        setMensaje(r.error);
        return;
      }

      const incompletos = r.incompletos ?? r.faltantes ?? [];
      setMensaje(
        incompletos.length > 0
          ? `Cerrado. Quedaron sin resultado: ${incompletos.join(", ")}.`
          : "Cerrado con todos los datos completos.",
      );
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="border-border overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[46rem]">
          <thead>
            <tr className="border-border bg-surface border-b">
              {[
                "Ejercicio",
                "Ha ganaderas",
                "Ventas",
                "Gasto",
                "Variación hacienda",
                "Resultado",
                "Margen/ha",
                "Retorno",
                "",
              ].map((h, i) => (
                <th
                  key={h || i}
                  className={cn(
                    "text-label text-text-muted px-3 py-2.5 uppercase",
                    i === 0 || i === 8 ? "text-left" : "text-right",
                  )}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {calculos.map((c) => {
              const completo = c.faltantes.length === 0;
              return (
                <tr key={c.etiqueta}>
                  <td className="text-body-sm text-text-primary px-3 py-2 font-medium">
                    {c.etiqueta}
                  </td>
                  {/* La superficie va PEGADA al indicador: cuando un campo pasa
                      a alquilado, el margen por hectárea sube y los kilos por
                      hectárea también, y sin este número al lado parece
                      gestión cuando es un cambio de denominador. */}
                  <td
                    data-numeric
                    className="text-body-sm text-text-secondary px-3 py-2 text-right"
                  >
                    {c.hectareasGanaderas > 0
                      ? `${formatHead(c.hectareasGanaderas)}${c.cambioDeUso ? " *" : ""}`
                      : "—"}
                  </td>
                  <td
                    data-numeric
                    className="text-body-sm text-text-secondary px-3 py-2 text-right"
                  >
                    {c.ventas > 0 ? formatUSD(c.ventas) : "—"}
                  </td>
                  <td
                    data-numeric
                    className="text-body-sm text-text-secondary px-3 py-2 text-right"
                  >
                    {c.gastoOperativo > 0 ? formatUSD(c.gastoOperativo) : "—"}
                  </td>
                  <td
                    data-numeric
                    className="text-body-sm text-text-secondary px-3 py-2 text-right"
                  >
                    {c.variacionHacienda !== null
                      ? formatUSD(c.variacionHacienda)
                      : "—"}
                  </td>
                  <td
                    data-numeric
                    className="text-body-sm text-text-primary px-3 py-2 text-right font-semibold"
                  >
                    {c.resultado !== null ? formatUSD(c.resultado) : "—"}
                  </td>
                  <td
                    data-numeric
                    className="text-body-sm text-text-secondary px-3 py-2 text-right"
                  >
                    {c.margenPorHectarea !== null
                      ? `${formatUSD(c.margenPorHectarea)}/ha`
                      : "—"}
                  </td>
                  <td
                    data-numeric
                    className="text-body-sm text-text-primary px-3 py-2 text-right font-semibold"
                  >
                    {c.retorno !== null ? formatPercent(c.retorno, 1) : "—"}
                  </td>
                  <td className="px-3 py-2">
                    {completo ? (
                      <span className="text-caption text-accent-text">
                        completo
                      </span>
                    ) : (
                      <span className="text-caption text-text-muted">
                        falta {c.faltantes.join(", ")}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          disabled={enCurso}
          onClick={() => correr(() => cerrarTodos())}
        >
          {enCurso ? "Cerrando…" : "Cerrar y recalcular todos"}
        </Button>
        {calculos[0] && (
          <Button
            variant="outline"
            size="sm"
            disabled={enCurso}
            onClick={() => correr(() => cerrarEjercicio(calculos[0].etiqueta))}
          >
            Cerrar solo {calculos[0].etiqueta}
          </Button>
        )}
        {calculos.some((c) => c.cambioDeUso) && (
          <p className="text-caption text-text-muted w-full">
            * ese ejercicio tuvo un cambio de uso a mitad de año: la superficie
            está ponderada por días.
          </p>
        )}
        {mensaje ? (
          <p className="text-body-sm text-text-secondary">{mensaje}</p>
        ) : (
          <p className="text-caption text-text-muted">
            Cerrar no congela: se puede volver a correr cuando entren los datos
            que faltan.
          </p>
        )}
      </div>
    </div>
  );
}
