import { RiFileWarningLine } from "@remixicon/react";

import { Panel } from "@/components/dashboard/panel";
import { InfoTip } from "@/components/primitives/info-tip";
import {
  EstadoCuota,
  ResponderPregunta,
  SubirComprobante,
} from "@/components/operaciones/detalle-acciones";
import {
  cruzar,
  esDeOtroTitular,
  estadoDe,
  gastosDe,
  retencionesDe,
  ROTULO_ESTADO,
  type Cruce,
  type Liquidacion,
} from "@/lib/datos/liquidaciones";
import { formatARS, formatDate, formatHead, formatKg } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * El papel de la consignataria desarmado: datos, qué se vendió, desglose,
 * cuotas, cruce con la planilla y el archivo original.
 *
 * Todo en pesos y con los números del comprobante: existe para poner el papel
 * al lado y que cada renglón coincida.
 */

export const pesos = (v: number) => formatARS(v, { decimals: 2 });

function Dato({
  label,
  children,
  ayuda,
}: {
  label: string;
  children: React.ReactNode;
  ayuda?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-label text-text-muted inline-flex items-center gap-1 uppercase">
        {label}
        {ayuda && <InfoTip>{ayuda}</InfoTip>}
      </dt>
      <dd className="text-body-sm text-text-primary">{children}</dd>
    </div>
  );
}

export function DetalleLiquidacion({
  liq,
  url,
  editable,
}: {
  liq: Liquidacion;
  url: string | null;
  editable: boolean;
}) {
  const estado = estadoDe(liq);
  const otro = esDeOtroTitular(liq);
  const gastos = gastosDe(liq);
  const retenciones = retencionesDe(liq);
  const cruces = cruzar(liq);
  const esPdf = liq.archivo?.toLowerCase().endsWith(".pdf");

  return (
    <>
      {(otro || estado === "compartida" || liq.pregunta) && (
        <div className="border-warning-foreground/30 bg-warning flex flex-col gap-2 rounded-md border px-4 py-3">
          {otro && (
            <p className="text-body-sm text-warning-foreground">
              <strong>A nombre de {liq.titular}</strong>
              {liq.titularCuit ? ` (CUIT ${liq.titularCuit})` : ""}, no de la
              sociedad. No se cuenta como venta del campo.
            </p>
          )}
          {estado === "compartida" && (
            <p className="text-body-sm text-warning-foreground">
              <strong>Consignación compartida:</strong> el papel dice{" "}
              {formatHead(liq.cabezas ?? 0)} cabezas y el campo se queda con{" "}
              {formatHead(liq.lineas.reduce((a, l) => a + l.cabezas, 0))}. Los
              kilos, gastos e IVA de la venta se prorratean.
            </p>
          )}
          {liq.pregunta && (
            <div className="flex flex-col gap-2">
              <p className="text-body-sm text-warning-foreground">
                <strong>Para preguntarle al campo:</strong> {liq.pregunta}
              </p>
              {editable && <ResponderPregunta liquidacionId={liq.id} />}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr] print:grid-cols-1">
        <div className="flex flex-col gap-5">
          <Panel
            label="Datos del comprobante"
            aside={ROTULO_ESTADO[estado]}
            ayuda="Lo que dice el papel de la consignataria. La fecha de operación es la del remate; la de liquidación es cuando la consignataria emitió el papel, que puede ser días o semanas después."
          >
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-4">
              <Dato label="Fecha de operación">
                {formatDate(liq.fechaOperacion)}
              </Dato>
              <Dato label="Fecha de liquidación">
                {liq.fechaLiquidacion ? formatDate(liq.fechaLiquidacion) : "—"}
              </Dato>
              <Dato
                label="Consignataria"
                ayuda="Quién remató y cobra la comisión. No es el comprador: por Rosgan liquidan varias consignatarias."
              >
                {liq.consignataria ?? "No figura en el papel"}
                {liq.consignatariaCuit && (
                  <span className="text-text-muted block">
                    CUIT {liq.consignatariaCuit}
                  </span>
                )}
              </Dato>
              <Dato label="Remate">{liq.remate ?? "—"}</Dato>
              <Dato
                label="A nombre de"
                ayuda="El titular de la hacienda según el papel. Si no es La Medialuna de Tostado S.A., la venta puede ser de otro campo."
              >
                <span className={cn(otro && "text-warning-foreground font-semibold")}>
                  {liq.titular}
                </span>
              </Dato>
              <Dato label="RENSPA">{liq.renspa ?? "—"}</Dato>
            </dl>
          </Panel>

          <Panel
            label="Qué se vendió"
            aside={`${formatHead(liq.cabezas ?? 0)} cab · ${liq.kilos ? formatKg(liq.kilos, { decimals: 0 }) : "sin kilos en el papel"}`}
            ayuda="Las filas de venta que el sistema armó con este papel, una por categoría. En una consignación compartida acá están solo las cabezas propias."
          >
            {liq.lineas.length > 0 ? (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="text-label text-text-muted uppercase">
                    <th className="border-border border-b px-4 py-2 text-left">Categoría</th>
                    <th className="border-border border-b px-4 py-2 text-right">Cab.</th>
                    <th className="border-border border-b px-4 py-2 text-right">Kilos</th>
                    <th className="border-border border-b px-4 py-2 text-right">$/kg</th>
                    <th className="border-border border-b px-4 py-2 text-right">Bruto</th>
                  </tr>
                </thead>
                <tbody className="text-body-sm">
                  {liq.lineas.map((l) => (
                    <tr key={l.id} className="border-border border-b last:border-b-0">
                      <td className="px-4 py-2.5">
                        {l.categoria}
                        <span className="text-caption text-text-muted block">
                          {l.comprador}
                        </span>
                        {l.nota && (
                          <span className="text-caption text-text-muted block">
                            {l.nota}
                          </span>
                        )}
                      </td>
                      <td data-numeric className="px-4 py-2.5 text-right">
                        {formatHead(l.cabezas)}
                      </td>
                      <td data-numeric className="px-4 py-2.5 text-right">
                        {l.kilos ? formatKg(l.kilos, { unit: false, decimals: 0 }) : "—"}
                      </td>
                      <td data-numeric className="px-4 py-2.5 text-right">
                        {l.kilos ? formatARS(l.bruto / l.kilos, { decimals: 0 }) : "—"}
                      </td>
                      <td data-numeric className="px-4 py-2.5 text-right">
                        {pesos(l.bruto)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-body-sm text-text-secondary px-4 py-4">
                Ninguna fila del sistema sale de este papel.
              </p>
            )}
          </Panel>

          <Panel
            label="Desglose"
            aside="en pesos, como en el papel"
            ayuda="Del bruto se descuentan los gastos de la consignataria, se suma el IVA y se restan las retenciones. Lo que queda es lo que se cobra, repartido en las cuotas de abajo."
          >
            <dl className="text-body-sm flex flex-col px-4 py-3">
              <Renglon label="Importe bruto" valor={pesos(liq.bruto)} fuerte />
              {liq.conceptos
                .filter((c) => c.grupo !== "retencion")
                .map((c, i) => (
                  <Renglon
                    key={`g-${i}`}
                    label={`${c.concepto}${c.alicuota !== null ? ` (${c.alicuota.toLocaleString("es-AR")}%)` : ""}`}
                    valor={pesos(c.importe)}
                    sangria
                  />
                ))}
              <Renglon label="Total de gastos" valor={pesos(-gastos)} />
              <Renglon label="IVA" valor={pesos(liq.iva)} />
              {liq.conceptos
                .filter((c) => c.grupo === "retencion")
                .map((c, i) => (
                  <Renglon
                    key={`r-${i}`}
                    label={c.concepto}
                    valor={pesos(c.importe)}
                    sangria
                  />
                ))}
              {retenciones > 0 && (
                <Renglon
                  label="Total de retenciones"
                  valor={pesos(-retenciones)}
                  ayuda="Impuesto que la consignataria retiene y paga a AFIP a cuenta de la sociedad. No es un gasto: se descuenta del impuesto a pagar."
                />
              )}
              <Renglon label="A cobrar" valor={pesos(liq.total)} fuerte total />
            </dl>
          </Panel>

          <Panel
            label="Cuotas"
            aside={`${liq.vencimientos.length} ${liq.vencimientos.length === 1 ? "pago" : "pagos"}`}
            ayuda="Cuándo y cuánto paga la consignataria, según el papel. Pasados 7 días de la fecha, la cuota se da por cobrada sola. Si no entró, avisalo acá: queda demorada, cuenta como deuda y aparece en notificaciones y en el calendario hasta que se marque cobrada."
          >
            <ul className="divide-border divide-y">
              {liq.vencimientos.map((v) => (
                <li
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                >
                  <span className="text-body-sm text-text-primary">
                    {formatDate(v.fecha)}
                    <span data-numeric className="text-text-secondary ml-3">
                      {pesos(v.importe)}
                    </span>
                  </span>
                  <EstadoCuota
                    id={v.id}
                    fecha={v.fecha}
                    cobradoEl={v.cobradoEl}
                    demorada={v.demorada}
                    demoradaNota={v.demoradaNota}
                    puedeEditar={editable}
                  />
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="flex flex-col gap-5">
          <Panel
            label="Planilla vs. papel"
            aside={liq.planilla ? `hoja ${liq.planilla.hoja}` : "no está en la planilla"}
            ayuda="Lo que anotó la planilla de Excel para esta misma venta, al lado de lo que dice el comprobante y de lo que quedó en el sistema. En rojo, donde la planilla no coincide con el papel. El sistema siempre sigue al papel."
          >
            <TablaCruce cruces={cruces} />
            {liq.nota && (
              <p className="text-body-sm text-text-secondary border-border border-t px-4 py-3 whitespace-pre-line">
                {liq.nota}
              </p>
            )}
          </Panel>

          <Panel
            label="Comprobante"
            aside={liq.archivo ?? "sin archivo"}
            className="print:break-before-page"
          >
            {url ? (
              esPdf ? (
                <object
                  data={url}
                  type="application/pdf"
                  className="h-[720px] w-full"
                  aria-label={`Comprobante ${liq.numero}`}
                >
                  <a href={url} className="text-accent-text p-4 block">
                    Abrir el PDF
                  </a>
                </object>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- URL firmada de vida corta: next/image la cachearía.
                <img
                  src={url}
                  alt={`Comprobante ${liq.numero}`}
                  className="w-full"
                />
              )
            ) : (
              <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
                <RiFileWarningLine size={28} className="text-text-muted" aria-hidden />
                <p className="text-body-sm text-text-secondary max-w-[40ch]">
                  El papel todavía no está subido al sistema
                  {liq.archivo ? ` (se espera ${liq.archivo})` : ""}. Los
                  números de esta pantalla ya están cargados a mano desde el
                  original.
                </p>
                {editable && (
                  <SubirComprobante
                    liquidacionId={liq.id}
                    numero={liq.numero}
                    ruta={liq.archivo}
                  />
                )}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

export function Renglon({
  label,
  valor,
  fuerte,
  total,
  sangria,
  ayuda,
}: {
  label: string;
  valor: string;
  fuerte?: boolean;
  total?: boolean;
  sangria?: boolean;
  ayuda?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-4 py-1.5",
        total && "border-border mt-1 border-t pt-2.5",
      )}
    >
      <dt
        className={cn(
          "inline-flex items-center gap-1",
          sangria ? "text-text-secondary pl-3" : "text-text-primary",
          fuerte && "font-semibold",
        )}
      >
        {label}
        {ayuda && <InfoTip>{ayuda}</InfoTip>}
      </dt>
      <dd
        data-numeric
        className={cn(
          "whitespace-nowrap",
          sangria ? "text-text-secondary" : "text-text-primary",
          fuerte && "font-semibold",
        )}
      >
        {valor}
      </dd>
    </div>
  );
}

function valorCruce(c: Cruce, v: number | string | null) {
  if (v === null || v === undefined) return "—";
  if (c.campo === "fecha")
    return String(v)
      .split(" · ")
      .map((f) => formatDate(f))
      .join(" · ");
  if (typeof v !== "number") return String(v);
  if (c.campo === "cabezas") return formatHead(v);
  if (c.campo === "kilos") return formatKg(v, { unit: false, decimals: 0 });
  return formatARS(v, { decimals: 0 });
}

function TablaCruce({ cruces }: { cruces: Cruce[] }) {
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="text-label text-text-muted uppercase">
          <th className="border-border border-b px-4 py-2 text-left"> </th>
          <th className="border-border border-b px-3 py-2 text-right">Planilla</th>
          <th className="border-border border-b px-3 py-2 text-right">Papel</th>
          <th className="border-border border-b px-4 py-2 text-right">Sistema</th>
        </tr>
      </thead>
      <tbody className="text-body-sm">
        {cruces.map((c) => (
          <tr key={c.campo} className="border-border border-b last:border-b-0">
            <th scope="row" className="text-text-secondary px-4 py-2 text-left font-normal">
              {c.rotulo}
            </th>
            <td
              data-numeric
              className={cn(
                "px-3 py-2 text-right",
                c.difiere
                  ? "text-danger-foreground bg-danger font-semibold"
                  : "text-text-secondary",
              )}
            >
              {valorCruce(c, c.planilla)}
            </td>
            <td data-numeric className="text-text-primary px-3 py-2 text-right">
              {valorCruce(c, c.comprobante)}
            </td>
            <td data-numeric className="text-text-primary px-4 py-2 text-right">
              {valorCruce(c, c.sistema)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

