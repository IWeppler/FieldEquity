import { Panel } from "@/components/dashboard/panel";
import type { ProducirOAlquilar as Comparacion } from "@/lib/agronomia";
import { formatHead, formatKg, formatPercent } from "@/lib/format";

/**
 * ¿Conviene producir o alquilar?
 *
 * Es la única pregunta estructural que tiene un inversor sobre un campo, y
 * ningún sistema de campo la contesta: todos reportan lo que pasó. El margen
 * bruto por hectárea contra la renta de la zona la contesta en una línea.
 *
 * El margen va también en kilos de novillo por hectárea porque es la unidad en
 * la que se habla el arrendamiento en el campo, y porque no la mueve la
 * devaluación.
 *
 * Sin renta cargada no se inventa una: se muestra el margen solo y se pide el
 * dato. Una comparación contra un número inventado es peor que no comparar.
 */
export function ProducirOAlquilar({
  comparacion,
  dinero,
}: {
  comparacion: Comparacion;
  dinero: (usd: number) => string;
}) {
  const { margenPorHectarea, rentaPorHectarea, ventaja, hectareas } =
    comparacion;

  // Las dos barras se escalan contra la mayor: lo que se compara es el largo.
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
    <Panel
      label="Producir o alquilar"
      aside={`${formatHead(hectareas)} ha ganaderas`}
      bodyClassName="flex flex-col"
    >
      <div className="flex flex-1 flex-col gap-4 px-4 py-4">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body-sm text-text-secondary">
              Margen bruto produciendo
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
            {formatKg(comparacion.kilosNovilloPorHectarea, {
              unit: false,
              decimals: 0,
            })}{" "}
            kg de novillo por hectárea al año
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body-sm text-text-secondary">
              Renta si lo a
            </span>
            <span
              data-numeric
              className="text-body-sm text-text-primary font-semibold"
            >
              {rentaPorHectarea ? `${dinero(rentaPorHectarea)}/ha` : "—"}
            </span>
          </div>
          {barra(rentaPorHectarea ?? 0, "bg-chart-scale-04")}
          <p className="text-caption text-text-muted mt-1">
            Sin hacienda, sin clima y sin gastos operativos
          </p>
        </div>
      </div>

      <div className="border-border bg-accent-tint border-t px-4 py-3">
        {ventaja !== null ? (
          <p className="text-body-sm text-text-primary">
            Producir rinde{" "}
            <strong className="font-semibold">
              {ventaja.toLocaleString("es-AR", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}
              ×
            </strong>{" "}
            lo que rendiría alquilar —- {formatPercent(ventaja - 1, 0)} más por
            hectárea. Esa diferencia es el pago por el trabajo y el riesgo de
            producir.
          </p>
        ) : (
          <p className="text-body-sm text-text-secondary">
            Falta la renta de referencia de la zona. Cargala en Configuración
            para saber si producir le gana a alquilar.
          </p>
        )}
      </div>
    </Panel>
  );
}
