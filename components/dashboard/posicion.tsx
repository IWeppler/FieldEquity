import { Panel, PiePanel } from "@/components/dashboard/panel";
import { FilaProporcion } from "@/components/dashboard/fila-proporcion";
import type {
  DescomposicionRetorno,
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

/* ------------------------------------------------- tierra contra operación */

export function DescomposicionDelRetorno({
  d,
  dolares,
}: {
  d: DescomposicionRetorno;
  dolares: (usd: number) => string;
}) {
  return (
    <Panel
      label="De dónde vino el retorno"
      aside="en USD"
      bodyClassName="flex flex-col"
    >
      <div className="flex flex-1 flex-col gap-1 px-4 pt-4 pb-2">
        {/* Las dos barras se escalan contra el total: el largo dice qué parte
            del retorno explicó cada cosa. */}
        <FilaProporcion
          label="Ganadería"
          labelWidth="w-32"
          proporcion={d.total !== 0 ? d.operacion / d.total : 0}
          value={formatPercent(d.operacion, 1)}
          trailing={formatPercent(d.total !== 0 ? d.operacion / d.total : 0, 0)}
        />
        {/* El alquiler es una fuente propia y no "otros ingresos": rinde
            neto, sin clima y sin capital inmovilizado en hacienda. */}
        <FilaProporcion
          label="Alquiler"
          labelWidth="w-32"
          proporcion={d.total !== 0 ? d.alquiler / d.total : 0}
          value={formatPercent(d.alquiler, 1)}
          trailing={formatPercent(d.total !== 0 ? d.alquiler / d.total : 0, 0)}
        />
        <FilaProporcion
          label="Tierra"
          labelWidth="w-32"
          proporcion={d.total !== 0 ? d.tierra / d.total : 0}
          value={formatPercent(d.tierra, 1)}
          trailing={formatPercent(d.parteDeLaTierra, 0)}
          atenuada
        />
      </div>

      <div className="border-border border-t px-4 py-3">
        <p className="text-body-sm text-text-secondary">
          La tierra se apreció{" "}
          <strong className="text-text-primary font-semibold">
            {dolares(d.apreciacionTierra)}
          </strong>{" "}
          sin que nadie criara una vaca, y el alquiler dejó{" "}
          <strong className="text-text-primary font-semibold">
            {dolares(d.renta)}.
          </strong>{" "}
          Lo que aportó administrar el rodeo es el{" "}
          {formatPercent(d.operacion, 1)} sobre el capital.
        </p>
      </div>

      <PiePanel
        label="Retorno total del ejercicio"
        value={formatPercent(d.total, 1)}
      />
    </Panel>
  );
}

/* ----------------------------------------------------------------- liquidez */

export function PanelLiquidez({
  l,
  dolares,
}: {
  l: Liquidez;
  dolares: (usd: number) => string;
}) {
  const parte = (v: number) => (l.total > 0 ? v / l.total : 0);

  return (
    <Panel
      label="Qué parte es convertible"
      aside="en USD"
      bodyClassName="flex flex-col"
    >
      <div className="flex flex-1 flex-col gap-1 px-4 pt-4 pb-2">
        <FilaProporcion
          label="Tierra"
          labelWidth="w-32"
          proporcion={parte(l.tierra)}
          value={formatPercent(parte(l.tierra), 0)}
          atenuada
        />
        <FilaProporcion
          label="Vientres y toros"
          labelWidth="w-32"
          proporcion={parte(l.estructural)}
          value={formatPercent(parte(l.estructural), 0)}
          atenuada
        />
        <FilaProporcion
          label="Hacienda vendible"
          labelWidth="w-32"
          proporcion={parte(l.realizable)}
          value={formatPercent(parte(l.realizable), 0)}
        />
      </div>

      <div className="border-border border-t px-4 py-3">
        <p className="text-body-sm text-text-secondary">
          Los vientres son capital de trabajo, no mercadería: venderlos deja al
          campo sin terneros el año que viene.
        </p>
      </div>

      <PiePanel
        label="Se puede vender en 90 días sin romper nada"
        value={`${dolares(l.realizable)} · ${formatPercent(l.parteRealizable, 0)}`}
      />
    </Panel>
  );
}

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

      <div className="border-border border-t px-4 py-3">
        <p className="text-caption text-text-muted">
          El rodeo está valuado a mercado. Estos son cinco supuestos explícitos,
          no un pronóstico: el sistema no proyecta precios.
        </p>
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
        <p className="text-caption text-text-muted mt-2">
          El patrimonio puede crecer sin que salga plata: la ganancia queda en
          forma de más vacas.
        </p>
      </div>
    </Panel>
  );
}
