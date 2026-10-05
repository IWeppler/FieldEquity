"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { FormularioCarga } from "@/components/carga/formulario-carga";
import { InfoTip } from "@/components/primitives/info-tip";
import { guardarSaldo } from "@/app/(app)/acciones-patrimonio";
import { formatPercent, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * De qué está hecho el patrimonio hoy.
 *
 * Un anillo y no una torta llena: el centro lleva el total, que es lo primero
 * que se pregunta. Cada porción tiene su nombre, monto y porcentaje en la
 * leyenda, así el color nunca es lo único que identifica una parte.
 *
 * Colores en orden fijo por parte —- no por tamaño—: los --serie-* de
 * globals.css, validados para que se distingan también con daltonismo. Son
 * los mismos en todo el producto, así hacienda es cobre acá y en cualquier otro
 * gráfico. Si una parte no tiene dato (la liquidez,
 * hasta que alguien cargue un saldo) aparece en la leyenda como "sin cargar",
 * no como un cero: un cero diría que no hay plata en el banco.
 */

export type ParteDelPatrimonio = {
  clave: "campos" | "hacienda" | "liquidez" | "cobros";
  label: string;
  /** Null = no hay dato cargado. */
  usd: number | null;
  detalle: string;
};

const COLOR: Record<ParteDelPatrimonio["clave"], string> = {
  campos: "var(--serie-campos)",
  hacienda: "var(--serie-hacienda)",
  liquidez: "var(--serie-liquidez)",
  cobros: "var(--serie-cobros)",
};

const R = 70;
const GROSOR = 22;
const C = 2 * Math.PI * R;

export function ComposicionPatrimonio({
  partes,
  editable,
}: {
  partes: ParteDelPatrimonio[];
  editable: boolean;
}) {
  const router = useRouter();
  const [activa, setActiva] = useState<string | null>(null);
  const conDato = partes.filter((p) => (p.usd ?? 0) > 0);
  const total = conDato.reduce((a, p) => a + (p.usd ?? 0), 0);

  // Arcos con 2px de separación del color de fondo entre porciones.
  const partesDelTotal = conDato.map((p) => (p.usd ?? 0) / total);
  const arcos = conDato.map((p, i) => {
    const parte = partesDelTotal[i];
    const previo = partesDelTotal.slice(0, i).reduce((x, y) => x + y, 0);
    return {
      ...p,
      parte,
      largo: Math.max(parte * C - 2, 0.5),
      offset: -previo * C,
    };
  });

  return (
    <section className="border-border bg-background flex flex-col overflow-hidden rounded-lg border">
      <header className="border-border bg-surface flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3">
        <h3 className="text-label text-text-muted inline-flex items-center gap-1 uppercase">
          Composición del patrimonio
          <InfoTip>
            <p>
              Lo que vale cada parte hoy, en dólares. <strong>Campos</strong>: a
              la última tasación. <strong>Hacienda</strong>: el rodeo valuado a
              precio de referencia. <strong>Liquidez</strong>: el último saldo
              cargado de cada caja y banco. <strong>Cobros pendientes</strong>:
              cuotas de ventas que todavía no entraron.
            </p>
          </InfoTip>
        </h3>
        <span className="text-caption text-text-muted">en USD · hoy</span>
      </header>

      <div className="flex flex-1 flex-col items-center gap-5 px-4 py-4 sm:flex-row sm:items-center">
        <figure className="relative shrink-0" aria-label="Composición del patrimonio">
          <svg
            viewBox="0 0 180 180"
            className="size-44"
            role="img"
            aria-label={arcos
              .map((a) => `${a.label} ${formatPercent(a.parte, 0)}`)
              .join(", ")}
          >
            <circle cx="90" cy="90" r={R} fill="none" stroke="var(--surface)" strokeWidth={GROSOR} />
            {arcos.map((a) => (
              <circle
                key={a.clave}
                cx="90"
                cy="90"
                r={R}
                fill="none"
                stroke={COLOR[a.clave]}
                strokeWidth={activa === a.clave ? GROSOR + 4 : GROSOR}
                strokeDasharray={`${a.largo} ${C - a.largo}`}
                strokeDashoffset={a.offset}
                transform="rotate(-90 90 90)"
                className="cursor-default transition-[stroke-width]"
                onMouseEnter={() => setActiva(a.clave)}
                onMouseLeave={() => setActiva(null)}
              >
                <title>{`${a.label}: ${formatUSD(a.usd ?? 0)} · ${formatPercent(a.parte, 1)}`}</title>
              </circle>
            ))}
          </svg>
          <figcaption className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-caption text-text-muted">Total</span>
            <span data-numeric className="text-body text-text-primary font-semibold">
              {formatUSD(total / 1_000_000, { decimals: 2 })} M
            </span>
          </figcaption>
        </figure>

        <ul className="flex w-full min-w-0 flex-col gap-2">
          {partes.map((p) => {
            const sinDato = p.usd === null;
            return (
              <li
                key={p.clave}
                onMouseEnter={() => !sinDato && setActiva(p.clave)}
                onMouseLeave={() => setActiva(null)}
                className={cn(
                  "flex items-start gap-2.5 rounded-sm px-1.5 py-1 transition-colors",
                  activa === p.clave && "bg-surface",
                )}
              >
                <span
                  className={cn(
                    "mt-1 size-2.5 shrink-0 rounded-full",
                    sinDato && "border-border-strong border border-dashed",
                  )}
                  style={sinDato ? undefined : { background: COLOR[p.clave] }}
                  aria-hidden
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-body-sm text-text-primary flex items-baseline justify-between gap-2">
                    <span>{p.label}</span>
                    <span data-numeric className="font-semibold whitespace-nowrap">
                      {sinDato
                        ? "Sin cargar"
                        : `${formatPercent(total ? (p.usd ?? 0) / total : 0, 0)}`}
                    </span>
                  </span>
                  <span className="text-caption text-text-muted">
                    {sinDato ? p.detalle : `${formatUSD(p.usd ?? 0)} · ${p.detalle}`}
                  </span>
                  {p.clave === "liquidez" && editable && (
                    <span className="mt-1">
                      <FormularioCarga
                        titulo={sinDato ? "Cargar saldo de caja o banco" : "Actualizar un saldo"}
                        descripcion="El saldo de una cuenta a una fecha. No pisa el anterior: la composición toma el último de cada cuenta. Cargá uno por cuenta (caja, cada banco)."
                        className="text-caption h-auto px-0 py-0 text-accent-text bg-transparent hover:bg-transparent hover:underline font-normal"
                        campos={[
                          { key: "cuenta", label: "Cuenta", tipo: "texto", hint: "“Caja”, “Banco Nación”, “Mercado Pago”." },
                          {
                            key: "fecha",
                            label: "Fecha",
                            tipo: "fecha",
                            inicial: new Date().toISOString().slice(0, 10),
                            medio: true,
                          },
                          {
                            key: "moneda",
                            label: "Moneda",
                            tipo: "opcion",
                            opciones: [
                              { value: "ARS", label: "Pesos" },
                              { value: "USD", label: "Dólares" },
                            ],
                            inicial: "ARS",
                            medio: true,
                          },
                          { key: "monto", label: "Saldo", tipo: "numero", paso: "0.01" },
                        ]}
                        onGuardar={async (v) => {
                          const r = await guardarSaldo({
                            fecha: v.fecha,
                            cuenta: v.cuenta,
                            monto: Number(v.monto),
                            moneda: v.moneda === "USD" ? "USD" : "ARS",
                          });
                          if ("ok" in r) router.refresh();
                          return r;
                        }}
                      />
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
