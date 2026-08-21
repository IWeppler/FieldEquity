import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { formatDelta } from "@/lib/format";
import { MESES_MINIMOS_PARA_GRAFICO, type PuntoMensual } from "@/lib/fixtures";

/**
 * Decide entre gráfico y comparación.
 *
 * Las operaciones se cargan una vez por mes. Con dos puntos, un gráfico de
 * línea dibuja una tendencia que no existe: dos números cualesquiera siempre
 * forman una recta, y esa recta se lee como "viene subiendo". Con menos de
 * MESES_MINIMOS_PARA_GRAFICO meses mostramos la comparación desnuda contra el
 * período anterior, que es lo único que los datos sostienen.
 *
 * No es un estado vacío ni un error: es la lectura correcta para esa cantidad
 * de datos, así que no lleva ícono de advertencia ni tono de disculpa.
 */

export type SerieOComparacionProps = {
  titulo: string;
  serie: PuntoMensual[];
  /** Qué número comparar cuando no alcanza para gráfico. */
  valor: (p: PuntoMensual) => number;
  /** Cómo mostrarlo. */
  formato: (n: number) => string;
  /** Etiquetas de los dos períodos comparados. */
  etiquetas: { actual: string; anterior: string };
  /** Subir es malo (gastos, deuda). */
  deltaInverted?: boolean;
  /** El gráfico, que solo se renderiza si hay historia suficiente. */
  children: ReactNode;
  className?: string;
};

export function SerieOComparacion({
  titulo,
  serie,
  valor,
  formato,
  etiquetas,
  deltaInverted = false,
  children,
  className,
}: SerieOComparacionProps) {
  const alcanza = serie.length >= MESES_MINIMOS_PARA_GRAFICO;

  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <h2 className="text-h2 text-text-primary">{titulo}</h2>

      {alcanza ? (
        <div className="border-border bg-background overflow-hidden rounded-lg border">
          {children}
        </div>
      ) : (
        <Comparacion
          serie={serie}
          valor={valor}
          formato={formato}
          etiquetas={etiquetas}
          deltaInverted={deltaInverted}
        />
      )}
    </section>
  );
}

function Comparacion({
  serie,
  valor,
  formato,
  etiquetas,
  deltaInverted,
}: Pick<
  SerieOComparacionProps,
  "serie" | "valor" | "formato" | "etiquetas" | "deltaInverted"
>) {
  const actual = serie.at(-1);
  const anterior = serie.at(-2);
  const faltan = MESES_MINIMOS_PARA_GRAFICO - serie.length;

  if (!actual) return null;

  const vActual = valor(actual);
  const vAnterior = anterior ? valor(anterior) : undefined;
  const delta =
    vAnterior !== undefined && vAnterior !== 0
      ? vActual / vAnterior - 1
      : undefined;

  const bueno =
    delta === undefined || delta === 0
      ? null
      : deltaInverted
        ? delta < 0
        : delta > 0;

  return (
    <div className="border-border bg-background overflow-hidden rounded-lg border">
      <div className="divide-border grid grid-cols-2 divide-x">
        <div className="px-4 py-3 lg:px-5 lg:py-4">
          <p className="text-label text-text-muted uppercase">
            {etiquetas.actual}
          </p>
          <p
            data-numeric
            className="text-metric text-text-primary mt-1.5 font-semibold"
          >
            {formato(vActual)}
          </p>
        </div>
        <div className="px-4 py-3 lg:px-5 lg:py-4">
          <p className="text-label text-text-muted uppercase">
            {etiquetas.anterior}
          </p>
          <p data-numeric className="text-metric text-text-muted mt-1.5">
            {vAnterior !== undefined ? formato(vAnterior) : "—"}
          </p>
        </div>
      </div>

      <div className="border-border flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t px-4 py-3 lg:px-5">
        {delta !== undefined ? (
          <span
            data-numeric
            className={cn(
              "text-body-sm font-semibold",
              bueno === null
                ? "text-text-muted"
                : bueno
                  ? "text-accent-text"
                  : "text-danger-foreground",
            )}
          >
            {formatDelta(delta)}
          </span>
        ) : (
          <span className="text-body-sm text-text-muted">
            Sin período previo para comparar
          </span>
        )}
        <span className="text-caption text-text-muted">
          {faltan === 1
            ? "Con un mes más de historia se muestra la evolución"
            : `Con ${faltan} meses más de historia se muestra la evolución`}
        </span>
      </div>
    </div>
  );
}
