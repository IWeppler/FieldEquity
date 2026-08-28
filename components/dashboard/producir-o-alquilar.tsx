import { Panel } from "@/components/dashboard/panel";
import type { ProducirOAlquilar as Comparacion } from "@/lib/agronomia";
import type { Cobro } from "@/lib/datos/alquiler";
import { formatDate, formatHead, formatKg } from "@/lib/format";

/**
 * Producir contra alquilar, con los datos del propio dueño.
 *
 * Antes esto se comparaba contra una "renta de referencia de la zona" que puse
 * yo. Ya no hace falta: Don Pancho está alquilado, así que el comparable es
 * perfecto —- mismo dueño, misma zona, mismo año, plata que entró de verdad.
 *
 * **No hay veredicto.** Las dos cifras no son equivalentes y decidir por el
 * lector sería esconder eso: el alquiler llega neto, sin riesgo climático
 * ni de precio, y libera el capital que la ganadería tiene inmovilizado en
 * hacienda. La ganadería, a cambio, es la que puede crecer. Se muestran los dos
 * números y las condiciones de cada uno.
 */
export function ProducirOAlquilar({
  comparacion,
  cobros,
  dinero,
}: {
  comparacion: Comparacion;
  /** Los cobros del período: van uno por uno, sin promediar. */
  cobros: Cobro[];
  dinero: (usd: number) => string;
}) {
  const { margenPorHectarea, rentaPorHectarea } = comparacion;
  const escala = Math.max(margenPorHectarea, rentaPorHectarea ?? 0, 1);

  const barra = (valor: number, color: string) => (
    <div className="bg-accent-tint mt-1.5 h-2.5 overflow-hidden rounded-xs">
      <div
        className={`h-full rounded-xs ${color}`}
        style={{ width: `${Math.max(0, (valor / escala) * 100)}%` }}
      />
    </div>
  );

  return (
    <Panel label="Producir o alquilar" aside="por hectárea, en USD">
      <div className="flex flex-col gap-4 px-4 py-4">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body-sm text-text-secondary">
              Ganadería · {formatHead(comparacion.hectareasGanaderas)} ha
            </span>
            <span
              data-numeric
              className="text-body-sm text-text-primary font-semibold"
            >
              {dinero(margenPorHectarea)}/ha
            </span>
          </div>
          {barra(margenPorHectarea, "bg-accent-text")}
          <p className="text-caption text-text-muted mt-1">
            Margen bruto, antes de retiros.{" "}
            {formatKg(comparacion.kilosNovilloPorHectarea, {
              unit: false,
              decimals: 0,
            })}{" "}
            kg de novillo por hectárea. Expuesto al clima y al precio de la
            hacienda, y con el capital inmovilizado en el rodeo.
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body-sm text-text-secondary">
              Alquiler · {formatHead(comparacion.hectareasArrendadas)} ha
            </span>
            <span
              data-numeric
              className="text-body-sm text-text-primary font-semibold"
            >
              {rentaPorHectarea !== null
                ? `${dinero(rentaPorHectarea)}/ha`
                : "—"}
            </span>
          </div>
          {barra(rentaPorHectarea ?? 0, "bg-chart-scale-04")}
          <p className="text-caption text-text-muted mt-1">
            Llega neto, sin riesgo climático ni de precio de la hacienda, y
            libera el capital que estaría inmovilizado en vacas. El canon sí
            sigue al precio del maíz.
          </p>
        </div>
      </div>

      {/* Los cobros, uno por uno. Los dos del año pueden caer a precios de maíz
          muy distintos, y promediarlos borra justo eso. */}
      {cobros.length > 0 && (
        <div className="border-border divide-border divide-y border-t">
          {cobros.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-2.5"
            >
              <span className="text-caption text-text-muted">
                {formatDate(c.fecha)} ·{" "}
                {formatKg(c.kgTotales, { unit: false, decimals: 0 })} kg de maíz
                a {c.precioCommodity.toLocaleString("es-AR")}/{c.unidadPrecio} (
                {c.fuentePrecio})
              </span>
              <span
                data-numeric
                className="text-body-sm text-text-primary font-semibold"
              >
                {c.montoUsd !== null ? dinero(c.montoUsd) : "—"}
              </span>
            </div>
          ))}
        </div>
      )}

      {comparacion.rentaIncompleta && (
        <div className="border-border bg-surface border-t px-4 py-3">
          <p className="text-caption text-text-muted">
            El contrato prevé {comparacion.cobrosEsperados} cobros en el período
            y hay {cobros.length} cargado
            {cobros.length === 1 ? "" : "s"}. El que falta no se estima: habría
            que suponer un precio de maíz.
          </p>
        </div>
      )}
    </Panel>
  );
}
