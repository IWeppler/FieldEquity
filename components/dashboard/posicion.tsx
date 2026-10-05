import { Panel, PiePanel } from "@/components/dashboard/panel";
import { FilaProporcion } from "@/components/dashboard/fila-proporcion";
import type {
  Escenario,
  Liquidez,
  RendimientoEnEfectivo,
  Volatilidad,
} from "@/lib/inversor";
import { formatPercent } from "@/lib/format";

/**
 * Los paneles que leen el campo como posición de una cartera.
 *
 * Están juntos en un archivo porque son la misma idea contada en cuatro
 * pedazos: de dónde vino el retorno, qué parte se puede convertir en plata, qué
 * le pasa si se mueve el precio, y qué tan repetible es. Separarlos en cuatro
 * archivos de treinta líneas no agrega nada.
 */



/* ------------------------------------------------------------ sensibilidad */

export function Sensibilidad({
  escenarios,
  dolares,
}: {
  escenarios: Escenario[];
  dolares: (usd: number) => string;
}) {
  return (
    <Panel
      nivel={3}
      label="Si se mueve el precio de la hacienda"
      aside="en USD"
      bodyClassName="flex flex-col"
    >
      <div className="flex-1 overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-border border-b">
              <th className="text-label text-text-muted px-4 py-2 text-left uppercase">
                Precio
              </th>
              <th className="text-label text-text-muted px-4 py-2 text-right uppercase">
                Patrimonio
              </th>
              <th className="text-label text-text-muted px-4 py-2 text-right uppercase">
                Impacto
              </th>
              <th className="text-label text-text-muted px-4 py-2 text-right uppercase">
                Retorno
              </th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {escenarios.map((e) => {
              const hoy = e.variacion === 0;
              return (
                <tr key={e.variacion} className={hoy ? "bg-accent-tint" : ""}>
                  <td
                    data-numeric
                    className={`text-body-sm px-4 py-2 ${hoy ? "text-text-primary font-semibold" : "text-text-secondary"}`}
                  >
                    {hoy ? "Hoy" : formatPercent(e.variacion, 0)}
                  </td>
                  <td
                    data-numeric
                    className="text-body-sm text-text-primary px-4 py-2 text-right"
                  >
                    {dolares(e.patrimonio)}
                  </td>
                  <td
                    data-numeric
                    className={`text-body-sm px-4 py-2 text-right ${
                      e.impacto < 0
                        ? "text-danger-foreground"
                        : e.impacto > 0
                          ? "text-accent-text"
                          : "text-text-muted"
                    }`}
                  >
                    {e.impacto === 0
                      ? "—"
                      : `${e.impacto > 0 ? "+" : "−"}${dolares(Math.abs(e.impacto))}`}
                  </td>
                  <td
                    data-numeric
                    className={`text-body-sm px-4 py-2 text-right ${e.retorno < 0 ? "text-danger-foreground" : "text-text-primary"}`}
                  >
                    {formatPercent(e.retorno, 1)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* ----------------------------------------- volatilidad y cupón contra total */

export function PerfilDeRiesgo({
  v,
  efectivo,
  dolares,
}: {
  v: Volatilidad;
  efectivo: RendimientoEnEfectivo;
  dolares: (usd: number) => string;
}) {
  return (
    <Panel
      nivel={3}
      label="Perfil del activo"
      aside={`${v.ejercicios} ejercicios · en USD`}
      bodyClassName="flex flex-col"
    >
      <div className="divide-border grid flex-1 grid-cols-2 divide-x">
        <div className="px-4 py-3">
          <p className="text-label text-text-muted uppercase">
            Retorno promedio
          </p>
          <p data-numeric className="text-h3 text-text-primary mt-1">
            {formatPercent(v.promedio, 1)}
          </p>
          <p className="text-caption text-text-muted mt-1">
            entre {formatPercent(v.peor, 1)} y {formatPercent(v.mejor, 1)}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-label text-text-muted uppercase">Volatilidad</p>
          <p data-numeric className="text-h3 text-text-primary mt-1">
            {v.suficiente ? `${formatPercent(v.desvio, 1)}` : "—"}
          </p>
          <p className="text-caption text-text-muted mt-1">
            {v.suficiente
              ? v.retornoAjustado !== null
                ? `${v.retornoAjustado.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}× de retorno por unidad de riesgo`
                : "sin dispersión"
              : "Hacen falta tres ejercicios cerrados"}
          </p>
        </div>
      </div>

      {/* Cupón contra retorno total: para alguien de renta fija es la primera
          distinción que hace. */}
      <div className="border-border border-t px-4 py-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-body-sm text-text-secondary">
            Se cobró en efectivo
          </span>
          <span
            data-numeric
            className="text-body-sm text-text-primary font-semibold"
          >
            {formatPercent(efectivo.enEfectivo, 1)} ·{" "}
            {dolares(efectivo.retiros)}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-body-sm text-text-secondary">
            Quedó adentro, en hacienda y tierra
          </span>
          <span
            data-numeric
            className="text-body-sm text-text-primary font-semibold"
          >
            {formatPercent(efectivo.retenido, 1)}
          </span>
        </div>
      </div>
    </Panel>
  );
}
