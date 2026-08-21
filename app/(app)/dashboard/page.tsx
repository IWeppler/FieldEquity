import { RiArrowRightLine } from "@remixicon/react";
import Link from "next/link";

import { StatStrip, StatRow, Stat, StatHero } from "@/components/primitives/stat-strip";
import { PeriodSelector } from "@/components/primitives/period-selector";
import { DataTable, type Column } from "@/components/primitives/data-table";
import { MoneyValue } from "@/components/primitives/money-value";
import { PatrimonioChart } from "@/components/charts/patrimonio-chart";
import { ResultadoChart } from "@/components/charts/resultado-chart";
import { SerieOComparacion } from "@/components/charts/serie-o-comparacion";
import {
  RESUMEN,
  VENTAS,
  ESTABLECIMIENTO,
  HISTORIA_MENSUAL,
} from "@/lib/fixtures";
import {
  formatDate,
  formatHead,
  formatKg,
  formatPercent,
  formatUSD,
} from "@/lib/format";

/**
 * Superficie del Inversor.
 *
 * Un selector de período arriba declara contra qué se compara todo, y la
 * franja de abajo muestra cada número con su delta y nada más. El objetivo es
 * que entre entero en una pantalla de desktop y se lea de corrido, como una
 * terminal, no que cada dato pelee por atención dentro de su propia tarjeta.
 */

type Venta = (typeof VENTAS)[number];

const columns: Column<Venta>[] = [
  {
    key: "venta",
    header: "Venta",
    primary: true,
    cell: (v) => `${v.categoria} · ${formatDate(v.fecha)}`,
  },
  { key: "comprador", header: "Comprador", cell: (v) => v.comprador },
  {
    key: "cabezas",
    header: "Cabezas",
    numeric: true,
    cell: (v) => <span data-numeric>{formatHead(v.cabezas)}</span>,
  },
  {
    key: "kilos",
    header: "Kilos",
    numeric: true,
    cell: (v) => (
      <span data-numeric>{formatKg(v.kilos, { unit: false, decimals: 0 })}</span>
    ),
  },
  {
    key: "total",
    header: "Total",
    numeric: true,
    cell: (v) => <MoneyValue value={v.total} className="font-semibold" />,
  },
];

export default function DashboardPage() {
  const resultado = RESUMEN.ingresos - RESUMEN.gastos;
  const resultadoAnterior = RESUMEN.ingresosAnterior - RESUMEN.gastosAnterior;
  const resultadoDelta = resultado / resultadoAnterior - 1;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <PeriodSelector
          desde={new Date(2026, 7, 1)}
          hasta={new Date(2026, 7, 31)}
          anterior={RESUMEN.periodoAnterior}
        />
        <p className="text-caption text-text-muted">
          {ESTABLECIMIENTO.nombre} · {formatHead(ESTABLECIMIENTO.hectareas)} ha ·{" "}
          <span data-numeric>
            {RESUMEN.tipoCambio.toLocaleString("es-AR")}
          </span>{" "}
          ARS/USD al {formatDate(RESUMEN.tipoCambioFecha)}
        </p>
      </header>

      <StatStrip>
        <StatHero
          label="Patrimonio bajo gestión"
          value={formatUSD(RESUMEN.valuacion)}
          delta={RESUMEN.valuacionDelta}
        />
        <StatRow cols={4}>
          <Stat
            label="Resultado"
            value={formatUSD(resultado)}
            delta={resultadoDelta}
          />
          <Stat
            label="Ingresos"
            value={formatUSD(RESUMEN.ingresos)}
            delta={RESUMEN.ingresosDelta}
          />
          <Stat
            label="Gastos"
            value={formatUSD(RESUMEN.gastos)}
            delta={RESUMEN.gastosDelta}
            deltaInverted
          />
          <Stat
            tone="debt"
            label="Cobranza vencida"
            value={formatUSD(RESUMEN.cobranzaVencida)}
            unit={`${RESUMEN.cobranzaVencidaDias} días · Frigorífico Rioplatense`}
          />
        </StatRow>
        <StatRow cols={2}>
          <Stat
            label="Existencia total"
            value={formatHead(RESUMEN.cabezas)}
            delta={RESUMEN.cabezasDelta}
            unit="cabezas"
          />
          <Stat
            label="Preñez"
            value={formatPercent(RESUMEN.prenez)}
            delta={RESUMEN.prenezDelta}
            unit="1.633 de 1.847 diagnosticadas"
          />
        </StatRow>
      </StatStrip>

      <div className="grid gap-6 xl:grid-cols-2">
        <SerieOComparacion
          titulo="Patrimonio"
          serie={HISTORIA_MENSUAL}
          valor={(p) => p.patrimonio}
          formato={formatUSD}
          etiquetas={{
            actual: RESUMEN.periodo,
            anterior: RESUMEN.periodoAnterior,
          }}
        >
          <PatrimonioChart serie={HISTORIA_MENSUAL} />
        </SerieOComparacion>

        <SerieOComparacion
          titulo="Ingresos, gastos y resultado"
          serie={HISTORIA_MENSUAL}
          valor={(p) => p.ingresos - p.gastos}
          formato={formatUSD}
          etiquetas={{
            actual: RESUMEN.periodo,
            anterior: RESUMEN.periodoAnterior,
          }}
        >
          <ResultadoChart serie={HISTORIA_MENSUAL} />
        </SerieOComparacion>
      </div>

      <section>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="text-h2 text-text-primary">Últimas ventas</h2>
          <Link
            href="/operaciones/ventas"
            className="text-accent-text text-caption inline-flex items-center gap-1 font-medium"
          >
            Ver todas
            <RiArrowRightLine size={15} aria-hidden />
          </Link>
        </div>
        {/* Preview, no listado: las últimas cuatro y "Ver todas" al lado del
            título. Con las nueve el dashboard deja de entrar en una pantalla. */}
        <DataTable
          columns={columns}
          rows={VENTAS.slice(0, 4)}
          rowKey={(v) => `${v.fecha}-${v.categoria}`}
        />
      </section>
    </div>
  );
}
