import { Panel } from "@/components/dashboard/panel";
import type { UsoEstablecimiento } from "@/lib/superficie";
import { formatDate, formatHead, formatPercent } from "@/lib/format";

/**
 * Los meses en que el campo estuvo alquilado sin cobrar canon.
 *
 * Va a la vista y no escondido. Superficie inmovilizada durante N meses sin
 * renta se lee como un agujero si aparece solo como un hueco en la serie: la
 * hectárea salió de la ganadería y no entró un peso. Contado con lo que se
 * apreció la tierra en ese mismo lapso, se lee por lo que fue —- una inversión
 * en desmonte que el inquilino pagó con trabajo en vez de con plata.
 *
 * El sistema no dice cuál de las dos lecturas es la correcta; muestra las dos
 * cifras y de cuándo a cuándo pasó.
 */
export function PeriodoSinCanon({
  usos,
  /** Apreciación de la tierra del campo en ese lapso, si se puede calcular. */
  apreciacion,
  dolares,
}: {
  usos: readonly UsoEstablecimiento[];
  apreciacion: number | null;
  dolares: (usd: number) => string;
}) {
  const tramos = usos.filter((u) => u.uso === "arrendado_sin_canon");
  if (tramos.length === 0) return null;

  const meses = (desde: string, hasta: string | null) => {
    const fin = hasta ? new Date(`${hasta}T00:00:00`) : new Date();
    const ini = new Date(`${desde}T00:00:00`);
    return Math.round(
      (fin.getFullYear() - ini.getFullYear()) * 12 +
        (fin.getMonth() - ini.getMonth()),
    );
  };

  const total = tramos.reduce((a, t) => a + meses(t.desde, t.hasta), 0);
  const hectareas = tramos.reduce((a, t) => a + t.superficieHa, 0);

  return (
    <Panel label="Superficie inmovilizada sin renta" aside="en USD">
      <div className="flex flex-col gap-3 px-4 py-4">
        {tramos.map((t) => (
          <div key={`${t.campo}-${t.desde}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <span className="text-body-sm text-text-secondary">
                {t.campo} · {formatDate(t.desde)} a{" "}
                {t.hasta ? formatDate(t.hasta) : "hoy"}
              </span>
              <span
                data-numeric
                className="text-body-sm text-text-primary font-semibold"
              >
                {formatHead(t.superficieHa)} ha · {meses(t.desde, t.hasta)}{" "}
                meses
              </span>
            </div>
          </div>
        ))}

        <p className="text-body-sm text-text-secondary">
          {formatHead(hectareas)} hectáreas estuvieron {total} meses fuera de la
          ganadería sin generar renta. No fue un hueco: el inquilino limpió el
          monte, y ese trabajo quedó en la apreciación del valor de la tierra.
        </p>
      </div>

      <div className="border-border bg-accent-tint border-t px-4 py-3">
        {apreciacion !== null ? (
          <p className="text-body-sm text-text-primary">
            En ese lapso la tierra se apreció{" "}
            <strong className="font-semibold">{dolares(apreciacion)}</strong>.
            Es lo que hay que poner del otro lado de los {total} meses sin canon
            para saber si el desmonte se pagó solo.
          </p>
        ) : (
          <p className="text-body-sm text-text-secondary">
            Falta la tasación de la tierra al inicio y al final de ese período
            para poder ponerle un número a lo que se ganó del otro lado.
          </p>
        )}
      </div>
    </Panel>
  );
}
