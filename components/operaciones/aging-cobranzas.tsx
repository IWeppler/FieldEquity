import { Panel, PiePanel } from "@/components/dashboard/panel";
import { FilaProporcion } from "@/components/dashboard/fila-proporcion";
import type { RiesgoDeCobranza } from "@/lib/inversor";
import { formatPercent } from "@/lib/format";

/**
 * La cobranza abierta por antigüedad y por comprador.
 *
 * El total vencido no dice si el problema es un cliente puntual o algo
 * sistemático. Los dos cortes juntos sí: un saldo grande a más de 90 días
 * concentrado en un solo comprador es riesgo de crédito, y los frigoríficos
 * quiebran seguido.
 */
export function AgingCobranzas({
  riesgo,
  dinero,
}: {
  riesgo: RiesgoDeCobranza;
  dinero: (usd: number) => string;
}) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel label="Antigüedad del saldo" bodyClassName="flex flex-col">
        <div className="flex flex-1 flex-col gap-1 px-4 pt-4 pb-2">
          {riesgo.tramos.map((t) => (
            <FilaProporcion
              key={t.tramo}
              label={t.tramo}
              labelWidth="w-24"
              proporcion={t.parte}
              value={dinero(t.saldo)}
              trailing={formatPercent(t.parte, 0)}
              // Lo corriente no es el problema: se atenúa para que el ojo vaya
              // a los tramos que sí lo son.
              atenuada={t.tramo === "Corriente"}
            />
          ))}
        </div>
        <PiePanel label="Saldo abierto" value={dinero(riesgo.saldoTotal)} />
      </Panel>

      <Panel label="Por comprador" bodyClassName="flex flex-col">
        <div className="flex-1 overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-border border-b">
                <th className="text-label text-text-muted px-4 py-2 text-left uppercase">
                  Comprador
                </th>
                <th className="text-label text-text-muted px-4 py-2 text-right uppercase">
                  Saldo
                </th>
                <th className="text-label text-text-muted px-4 py-2 text-right uppercase">
                  Vencido
                </th>
                <th className="text-label text-text-muted px-4 py-2 text-right uppercase">
                  Días
                </th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {riesgo.porComprador.map((c) => (
                <tr key={c.comprador}>
                  <td className="text-body-sm text-text-primary px-4 py-2">
                    {c.comprador}
                    <span className="text-caption text-text-muted ml-2">
                      {formatPercent(c.parte, 0)}
                    </span>
                  </td>
                  <td
                    data-numeric
                    className="text-body-sm text-text-primary px-4 py-2 text-right"
                  >
                    {dinero(c.saldo)}
                  </td>
                  <td
                    data-numeric
                    className={`text-body-sm px-4 py-2 text-right ${c.vencido > 0 ? "text-danger-foreground font-semibold" : "text-text-muted"}`}
                  >
                    {c.vencido > 0 ? dinero(c.vencido) : "—"}
                  </td>
                  <td
                    data-numeric
                    className="text-body-sm text-text-secondary px-4 py-2 text-right"
                  >
                    {c.diasMaximo > 0 ? c.diasMaximo : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-border bg-debt border-t px-4 py-3">
          <p className="text-body-sm text-debt-foreground">
            El comprador más grande concentra{" "}
            <strong className="font-semibold">
              {formatPercent(riesgo.concentracion, 0)}
            </strong>{" "}
            del saldo abierto. Si ese cliente cae, cae esa plata.
          </p>
        </div>
      </Panel>
    </div>
  );
}
