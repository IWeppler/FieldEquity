import { RiBankLine } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { EmptyState } from "@/components/primitives/empty-state";
import { Pagination } from "@/components/primitives/pagination";
import { StatRow, Stat } from "@/components/primitives/stat-strip";
import { Panel } from "@/components/dashboard/panel";
import {
  cuotasDeGasto,
  RENGLONES_SIN_IMPORTE,
  ROTULO_RUBRO,
  traerCuentaParticular,
  type MovimientoCuenta,
  type Rubro,
} from "@/lib/datos/cuenta-particular";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { filtrarYPaginar } from "@/lib/tabla";
import { formatARS, formatDate, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Cuenta particular de E.W, renglón por renglón y con el saldo recalculado.
 *
 * Existe para poder seguir la cuenta sin abrir el Excel: el saldo que anota la
 * planilla al lado del que da la suma, y lo que había que agregar para que
 * cierren. En pesos, como la planilla.
 */

export const dynamic = "force-dynamic";

const pesos = (v: number) => formatARS(v);

const PERSONA: Record<string, string> = {
  EW: "E.W",
  JW: "J.W",
  NW: "Nicolás",
  LML: "Sociedad",
};

const columnas: Column<MovimientoCuenta>[] = [
  {
    key: "fila",
    header: "Fila",
    numeric: true,
    sortable: true,
    ayuda: "Número de renglón en la planilla de Excel, para ubicarlo rápido.",
    cell: (m) => <span data-numeric className="text-text-muted">{m.fila}</span>,
  },
  {
    key: "concepto",
    header: "Movimiento",
    primary: true,
    cell: (m) => (
      <span className="flex flex-col gap-0.5">
        <span>
          {m.concepto || <span className="text-text-muted">Sin concepto</span>}
        </span>
        <span
          className={cn(
            "text-caption",
            m.fechaFueraDeOrden ? "text-warning-foreground" : "text-text-muted",
          )}
        >
          {formatDate(m.fecha)}
          {m.fechaFueraDeOrden && " · fecha fuera de orden"}
          {" · "}
          {ROTULO_RUBRO[m.rubro]}
          {m.personas.length > 0 &&
            ` · ${m.personas.map((p) => PERSONA[p]).join(", ")}`}
        </span>
        {m.nota && (
          <span className="text-caption text-warning-foreground">{m.nota}</span>
        )}
      </span>
    ),
  },
  {
    key: "ingreso",
    header: "Ingreso",
    numeric: true,
    sortable: true,
    ayuda: "Plata que entra a la cuenta de E.W: transferencias de la sociedad, devoluciones, sueldos que pagó la sociedad por cuenta de E.W.",
    cell: (m) =>
      m.ingreso ? <span data-numeric>{pesos(m.ingreso)}</span> : null,
  },
  {
    key: "egreso",
    header: "Egreso",
    numeric: true,
    sortable: true,
    ayuda: "Lo que E.W pone o debe: su parte del gasto mensual, expensas, facturas que pagó.",
    cell: (m) =>
      m.egreso ? <span data-numeric>{pesos(m.egreso)}</span> : null,
  },
  {
    key: "saldo",
    header: "Saldo",
    numeric: true,
    ayuda:
      "El saldo que anota la planilla en ese renglón. Si el recalculado (sumando desde el principio) da otro número, aparece abajo en rojo.",
    cell: (m) => {
      const difiere =
        m.saldoPlanilla !== null &&
        Math.abs(m.saldoPlanilla - m.saldoCalculado) > 1;
      return (
        <span className="flex flex-col items-end">
          <span
            data-numeric
            className={m.saldoCalculado < 0 ? "text-debt-foreground" : undefined}
          >
            {pesos(m.saldoPlanilla ?? m.saldoCalculado)}
          </span>
          {difiere && (
            <span data-numeric className="text-caption text-danger-foreground">
              suma: {pesos(m.saldoCalculado)}
            </span>
          )}
        </span>
      );
    },
  },
];

const RUBROS = Object.keys(ROTULO_RUBRO) as Rubro[];

export default async function CuentaParticularPage(
  props: PageProps<"/operaciones/cuenta-particular">,
) {
  const params = await props.searchParams;
  const movs = await traerCuentaParticular();

  // Presupuesto cargado por mes, para comparar con el gasto que surge de la
  // cuota de E.W. Mismos pesos nominales: la comparación es mes contra mes.
  const supabase = await crearClienteServidor();
  const { data: gastos } = await supabase
    .from("gastos")
    .select("fecha, monto, naturaleza, categorias_gasto(naturaleza)")
    .is("deleted_at", null)
    .gte("fecha", "2021-01-01");
  const presupuesto = new Map<string, number>();
  for (const g of gastos ?? []) {
    const rubro = Array.isArray(g.categorias_gasto)
      ? g.categorias_gasto[0]
      : g.categorias_gasto;
    const nat = g.naturaleza ?? rubro?.naturaleza ?? "operativo";
    if (nat !== "operativo") continue;
    const mes = g.fecha.slice(0, 7);
    presupuesto.set(mes, (presupuesto.get(mes) ?? 0) + Number(g.monto));
  }

  const ultimo = movs.at(-1);
  const saldoPlanilla = ultimo?.saldoPlanilla ?? 0;
  const saldoCalculado = ultimo?.saldoCalculado ?? 0;
  const ingresos = movs.reduce((a, m) => a + m.ingreso, 0);
  const egresos = movs.reduce((a, m) => a + m.egreso, 0);
  const cierra = Math.abs(saldoPlanilla - saldoCalculado) <= 1;

  const cuotas = cuotasDeGasto(movs).reverse();

  const { filas, total, pagina, porPagina, orden } = filtrarYPaginar(
    movs,
    params,
    {
      buscarEn: (m) => [m.concepto, m.nota, m.fecha],
      filtros: [
        { key: "rubro", valor: (m) => m.rubro },
        { key: "persona", valor: (m) => (m.personas.includes("JW") ? "JW" : m.personas.includes("NW") ? "NW" : "otro") },
        { key: "anio", valor: (m) => m.fecha.slice(0, 4) },
      ],
      ordenables: {
        fila: (m) => m.fila,
        ingreso: (m) => m.ingreso || null,
        egreso: (m) => m.egreso || null,
      },
      ordenPorDefecto: { key: "fila", dir: "desc" },
      porPagina: 25,
    },
  );

  const anios = [...new Set(movs.map((m) => m.fecha.slice(0, 4)))].sort().reverse();

  return (
    <div className="flex flex-col gap-6">
      <div className="border-border overflow-hidden rounded-md border">
        <StatRow cols={4}>
          <Stat
            label="Saldo según la planilla"
            value={pesos(saldoPlanilla)}
            tone={saldoPlanilla < 0 ? "debt" : "default"}
            unit={`al ${ultimo ? formatDate(ultimo.fecha) : "—"} · fila ${ultimo?.fila ?? "—"}`}
            ayuda="El último saldo que arrastra la planilla. Negativo quiere decir que E.W le debe a la sociedad."
          />
          <Stat
            label="Saldo sumando los movimientos"
            value={pesos(saldoCalculado)}
            unit={cierra ? "Coincide con la planilla" : `Diferencia ${pesos(saldoPlanilla - saldoCalculado)}`}
            ayuda="Ingresos menos egresos, renglón por renglón desde el saldo inicial. Si coincide con el de la planilla, no falta ni sobra ningún movimiento."
          />
          <Stat
            label="Ingresos"
            value={pesos(ingresos)}
            unit={`${movs.filter((m) => m.ingreso).length} movimientos`}
          />
          <Stat
            label="Egresos"
            value={pesos(egresos)}
            unit={`${movs.filter((m) => m.egreso).length} movimientos`}
          />
        </StatRow>
      </div>

      <div className="border-border bg-surface flex flex-col gap-2 rounded-md border px-4 py-3">
        <p className="text-body-sm text-text-primary font-semibold">
          Por qué antes el saldo no cerraba
        </p>
        <ul className="text-body-sm text-text-secondary flex list-disc flex-col gap-1 pl-5">
          <li>
            <strong className="text-text-primary">Fila 190:</strong> una
            transferencia de $700.000 con la fecha mal tipeada (17/02/1904). No
            había entrado al sistema. Va entre el 10/08 y el 24/08/2023.
          </li>
          <li>
            <strong className="text-text-primary">Fila 435:</strong> un ingreso
            de $4.000.000 sin fecha ni concepto, debajo del último movimiento.
            Tampoco había entrado. Es lo que lleva el saldo de −$5.792.746 a
            −$1.792.746: <em>¿qué es y de cuándo?</em>
          </li>
          <li>
            <strong className="text-text-primary">Saldo inicial:</strong> la
            planilla arranca debiendo $44.635 (la primera fila ya muestra
            −$34.542 después de un ingreso de $10.093). Se agregó como renglón.
          </li>
        </ul>
        <p className="text-body-sm text-text-secondary">
          Con eso la suma da exactamente el saldo de la planilla. La cuenta es
          de <strong>E.W</strong>; los conceptos que nombran a <strong>J.W</strong>{" "}
          son plata que pasa entre la sociedad y J.W por esta cuenta.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Panel
          label="Gasto real estimado vs. presupuesto"
          aside="en pesos, por mes"
          ayuda={
            <>
              <p>
                Cada mes E.W paga una parte del gasto de la sociedad (“32 % LML
                dic.23”, “29 % LML junio 25”). Si ese porcentaje es sobre el
                gasto TOTAL del mes, dividiendo la cuota por el porcentaje sale
                cuánto se gastó de verdad.
              </p>
              <p>
                Es una estimación: hay que confirmar que el porcentaje es sobre
                todo el gasto. La columna Presupuesto es lo cargado desde el
                PLAN LML FINANCIERO para ese mes.
              </p>
            </>
          }
        >
          {cuotas.length > 0 ? (
            <table className="w-full border-collapse">
              <thead>
                <tr className="text-label text-text-muted uppercase">
                  <th className="border-border border-b px-4 py-2 text-left">Mes</th>
                  <th className="border-border border-b px-3 py-2 text-right">Cuota E.W</th>
                  <th className="border-border border-b px-3 py-2 text-right">Gasto real</th>
                  <th className="border-border border-b px-4 py-2 text-right">Presupuesto</th>
                </tr>
              </thead>
              <tbody className="text-body-sm">
                {cuotas.slice(0, 18).map((c) => {
                  const presu = presupuesto.get(c.mes) ?? null;
                  return (
                    <tr key={`${c.fecha}-${c.cuota}`} className="border-border border-b last:border-b-0">
                      <td className="px-4 py-2">
                        {c.mes.split("-").reverse().join("/")}
                        <span className="text-caption text-text-muted block">
                          {formatPercent(c.porcentaje, 0)}
                          {c.porcentajeSupuesto && " (supuesto)"}
                        </span>
                      </td>
                      <td data-numeric className="px-3 py-2 text-right">{pesos(c.cuota)}</td>
                      <td data-numeric className="px-3 py-2 text-right font-semibold">
                        {pesos(c.gastoImplicito)}
                      </td>
                      <td data-numeric className="text-text-secondary px-4 py-2 text-right">
                        {presu !== null ? pesos(presu) : "—"}
                        {presu !== null && presu > 0 && (
                          <span className="text-caption text-text-muted block">
                            real = {(c.gastoImplicito / presu).toLocaleString("es-AR", { maximumFractionDigits: 1 })}×
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="text-body-sm text-text-secondary px-4 py-4">
              No hay cuotas de gasto en la cuenta.
            </p>
          )}
        </Panel>

        <Panel
          label="Renglones con texto y sin importe"
          aside={`${RENGLONES_SIN_IMPORTE.length} en la planilla`}
          ayuda="Renglones que tienen concepto pero el importe vacío o en cero. No mueven el saldo, por eso no están en la tabla, pero algunos avisan de plata que faltó anotar."
        >
          <ul className="divide-border divide-y">
            {RENGLONES_SIN_IMPORTE.map((r) => (
              <li key={r.fila} className="flex flex-col gap-1 px-4 py-3">
                <span className="text-body-sm text-text-primary">
                  Fila {r.fila} · {formatDate(r.fecha)} · “{r.concepto}”
                </span>
                <span className="text-caption text-text-secondary">{r.lectura}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <DataTableToolbar
        busqueda={{ placeholder: "Buscar concepto o fecha" }}
        filtros={[
          {
            key: "rubro",
            label: "Tipo",
            opciones: RUBROS.map((r) => ({ value: r, label: ROTULO_RUBRO[r] })),
          },
          {
            key: "persona",
            label: "Quién aparece",
            opciones: [
              { value: "JW", label: "J.W" },
              { value: "NW", label: "Nicolás" },
              { value: "otro", label: "Ninguno de los dos" },
            ],
          },
          {
            key: "anio",
            label: "Año",
            opciones: anios.map((a) => ({ value: a, label: a })),
          },
        ]}
      />

      <DataTable
        columns={columnas}
        rows={filas}
        rowKey={(m) => m.id}
        orden={orden}
        pagination={
          <Pagination page={pagina} pageSize={porPagina} total={total} unidad="movimientos" />
        }
        empty={
          <EmptyState
            icon={RiBankLine}
            title="No hay movimientos que coincidan"
            hint="Probá con otro texto o limpiá los filtros."
          />
        }
      />
    </div>
  );
}
