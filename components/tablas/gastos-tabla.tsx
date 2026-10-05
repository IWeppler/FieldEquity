"use client";

import { RiWalletLine } from "@remixicon/react";

import { TablaConCarga } from "@/components/carga/tabla-con-carga";
import { type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { MoneyValue } from "@/components/primitives/money-value";
import { StatStrip, StatRow, Stat } from "@/components/primitives/stat-strip";
import { opcionesDe } from "@/lib/tabla";
import { cn } from "@/lib/utils";
import { useMoneda } from "@/components/moneda/moneda-provider";
import { guardarGasto } from "@/app/(app)/operaciones/acciones";
import { GRUPOS_GASTO } from "@/lib/grupos-gasto";
import { formatDate, formatMoneda, formatPercent } from "@/lib/format";

export type Gasto = {
  fecha: string;
  /** Grupo corto: "Viáticos", "Sanidad". */
  categoria: string;
  /** Rubro de la base, como detalle. */
  rubro?: string;
  /**
   * "operativo" cuesta producir carne; "retiro" es plata que sale del campo
   * para la familia. Los retiros NO entran en el resultado de la operación.
   */
  naturaleza: string;
  /** "Fijo" corre igual haya o no hacienda; "Variable" sigue al ganado. */
  tipo: string;
  descripcion: string;
  monto: number;
};

const TIPOS = [
  { value: "Fijo", label: "Fijo" },
  { value: "Variable", label: "Variable" },
];

const NATURALEZAS = [
  { value: "operativo", label: "Egreso del negocio" },
  { value: "retiro", label: "Retiro" },
];

const esRetiro = (g: Gasto) => g.naturaleza === "retiro";

const columns: Column<Gasto>[] = [
  {
    key: "descripcion",
    header: "Gasto",
    primary: true,
    sortable: true,
    cell: (g) => g.descripcion,
  },
  {
    key: "categoria",
    header: "Grupo",
    sortable: true,
    ayuda:
      "Grupo corto del gasto. Si el rubro original es más específico (provista, hotelería, legales), aparece abajo.",
    cell: (g) =>
      g.rubro && g.rubro !== g.categoria && g.rubro !== "—" ? (
        <span className="flex flex-col">
          <span>{g.categoria}</span>
          <span className="text-caption text-text-muted">{g.rubro}</span>
        </span>
      ) : (
        g.categoria
      ),
  },
  {
    key: "naturaleza",
    header: "Concepto",
    sortable: true,
    // Un retiro al lado de un gasto de sanidad, sin distinguir, es lo que hace
    // que la rentabilidad de la operación se lea mal.
    cell: (g) =>
      esRetiro(g) ? (
        <span className="bg-debt text-debt-foreground text-body-sm inline-block rounded-sm px-2.5 py-1 font-medium">
          Retiro
        </span>
      ) : (
        <span className="text-text-secondary text-body-sm">Negocio</span>
      ),
  },
  {
    key: "tipo",
    header: "Tipo",
    sortable: true,
    // Un fijo pesa distinto que un variable, así que se distingue de un
    // vistazo: el fijo va marcado, el variable queda en gris.
    cell: (g) => (
      <span
        className={cn(
          "text-body-sm inline-block rounded-sm px-2.5 py-1 font-medium",
          g.tipo === "Fijo"
            ? "bg-surface text-text-primary border-border border"
            : "text-text-secondary",
        )}
      >
        {g.tipo}
      </span>
    ),
  },
  {
    key: "fecha",
    header: "Fecha",
    sortable: true,
    cell: (g) => formatDate(g.fecha),
  },
  {
    key: "monto",
    header: "Monto",
    numeric: true,
    sortable: true,
    cell: (g) => <MoneyValue value={g.monto} className="font-semibold" />,
  },
];

const hoy = () => new Date().toISOString().slice(0, 10);

/**
 * Las dos aperturas del gasto, que responden preguntas distintas.
 *
 * Operativo contra retiro es la primera: cuánto cuesta producir y cuánto se
 * sacó. Fijo contra variable es la segunda, y solo tiene sentido sobre el
 * gasto operativo —- un retiro no "sigue al ganado".
 */
function aperturas(gastos: readonly Gasto[]) {
  const operativos = gastos.filter((g) => !esRetiro(g));
  const operativo = operativos.reduce((a, g) => a + g.monto, 0);
  const retiros = gastos.filter(esRetiro).reduce((a, g) => a + g.monto, 0);
  const fijo = operativos
    .filter((g) => g.tipo === "Fijo")
    .reduce((a, g) => a + g.monto, 0);

  return {
    operativo,
    retiros,
    fijo,
    variable: operativo - fijo,
    rubrosOperativos: new Set(operativos.map((g) => g.categoria)).size,
  };
}

/** Rubro operativo que más pesa y cuánto del gasto del negocio se lleva. */
function mayorRubro(todos: readonly Gasto[]) {
  const gastos = todos.filter((g) => !esRetiro(g));
  const porRubro = new Map<string, number>();
  for (const g of gastos) {
    porRubro.set(g.categoria, (porRubro.get(g.categoria) ?? 0) + g.monto);
  }
  const total = gastos.reduce((a, g) => a + g.monto, 0);
  const [rubro, monto] = [...porRubro.entries()].sort(
    (a, b) => b[1] - a[1],
  )[0] ?? ["", 0];
  return {
    rubro,
    monto,
    parte: total > 0 ? monto / total : 0,
    total,
    rubros: porRubro.size,
  };
}

export function GastosTabla({ inicial }: { inicial: readonly Gasto[] }) {
  const { moneda, aMostrar, aCanonico } = useMoneda();
  const simbolo = moneda === "ARS" ? "$" : "USD";
  const dinero = (valorUSD: number) => formatMoneda(aMostrar(valorUSD), moneda);

  return (
    <TablaConCarga
      inicial={inicial}
      columns={columns}
      rowKey={(g, i) => `${g.fecha}-${g.descripcion}-${i}`}
      unidad="gastos"
      busqueda={{ placeholder: "Buscar descripción o categoría" }}
      opcionesTabla={{
        buscarEn: (g) => [g.descripcion, g.categoria, g.tipo],
        filtros: [
          { key: "categoria", valor: (g) => g.categoria },
          { key: "tipo", valor: (g) => g.tipo },
          { key: "naturaleza", valor: (g) => g.naturaleza },
        ],
        ordenables: {
          descripcion: (g) => g.descripcion,
          categoria: (g) => g.categoria,
          tipo: (g) => g.tipo,
          naturaleza: (g) => g.naturaleza,
          fecha: (g) => g.fecha,
          monto: (g) => g.monto,
        },
      }}
      filtros={(filas) => [
        {
          key: "categoria",
          label: "Grupo",
          opciones: opcionesDe(filas, (g) => g.categoria),
        },
        { key: "tipo", label: "Tipo", opciones: TIPOS },
        { key: "naturaleza", label: "Concepto", opciones: NATURALEZAS },
      ]}
      empty={
        <EmptyState
          icon={RiWalletLine}
          title="No hay gastos que coincidan con la búsqueda"
          hint="Probá con otra descripción o limpiá los filtros."
        />
      }
      // Las cifras de arriba cuentan TODOS los gastos, incluido lo que se acaba
      // de cargar: si el gasto entra a la tabla pero no al total, el total miente.
      // Cuatro cifras y la primera separación es operativo contra retiro: es
      // la que decide si la rentabilidad del negocio se lee bien.
      encabezado={(filas) => {
        const { rubro, monto, parte } = mayorRubro(filas);
        const { operativo, retiros, fijo, variable, rubrosOperativos } =
          aperturas(filas);
        const parteDe = (x: number) =>
          formatPercent(operativo > 0 ? x / operativo : 0, 0);

        return (
          <StatStrip>
            <StatRow cols={4}>
              <Stat
                tone="debt"
                label="Retiros"
                value={dinero(retiros)}
                unit="Sin contraprestación"
              />
              <Stat
                label="Egreso del negocio"
                value={dinero(operativo)}
                unit={`${rubrosOperativos} rubros · sin retiros`}
              />

              <Stat
                label="Fijo / variable"
                value={`${parteDe(fijo)} / ${parteDe(variable)}`}
                unit={`${dinero(fijo)} corre igual · ${dinero(variable)} sigue al ganado`}
              />
              <Stat
                label="Mayor grupo"
                value={dinero(monto)}
                unit={`${rubro} · ${formatPercent(parte, 0)} del egreso del negocio`}
              />
            </StatRow>
          </StatStrip>
        );
      }}
      carga={{
        titulo: "Cargar un egreso",
        campos: () => [
          { key: "fecha", label: "Fecha", tipo: "fecha", inicial: hoy(), medio: true },
          {
            key: "grupo",
            label: "Grupo",
            tipo: "opcion",
            opciones: GRUPOS_GASTO.map((g) => ({ value: g.grupo, label: g.grupo })),
            medio: true,
            hint: "Provista y hotelería van en Viáticos; legales y lo que no entre, en Otros.",
          },
          {
            key: "concepto",
            label: "Concepto",
            tipo: "texto",
            opcional: true,
            hint: "Qué fue: “vacuna aftosa”, “honorarios escribano”. En Otros es obligatorio.",
          },
          {
            key: "monto",
            label: `Monto (${moneda === "ARS" ? "$" : "USD"})`,
            tipo: "numero",
            paso: "0.01",
          },
        ],
        // Solo para la firma de TablaConCarga: con `persistir` la fila llega
        // de la base al refrescar, con su tipo y naturaleza del rubro.
        aFila: (v) => ({
          fecha: v.fecha,
          categoria: v.grupo,
          naturaleza: v.grupo === "Retiros de la familia" ? "retiro" : "operativo",
          tipo: "Variable",
          descripcion: v.concepto,
          monto: aCanonico(Number(v.monto)),
        }),
        persistir: (v) =>
          guardarGasto({
            fecha: v.fecha,
            grupo: v.grupo,
            concepto: v.concepto,
            monto: Number(v.monto),
            moneda,
          }),
      }}
    />
  );
}
