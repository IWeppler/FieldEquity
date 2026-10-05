import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { RiWalletLine } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import { MoneyValue } from "@/components/primitives/money-value";
import { EmptyState } from "@/components/primitives/empty-state";
import { Stat } from "@/components/primitives/stat-strip";
import {
  traerCobranzas,
  type EstadoCobranza,
  type FilaCobranza,
} from "@/lib/datos/operaciones";
import { filtrarYPaginar, opcionesDe, type OpcionesTabla } from "@/lib/tabla";
import { formatDate, formatHead, formatPercent } from "@/lib/format";
import { monedaActual } from "@/lib/moneda-servidor";

type Cobranza = FilaCobranza;

const CARD = "border-border rounded-lg border";

/**
 * Tramos de antigüedad de lo demorado. Antes eran una tabla aparte; ahora
 * son un filtro de la tabla general y un desglose en la card, así se cruzan
 * con el comprador y el estado en vez de verse sueltos.
 */
const TRAMOS = [
  { value: "1-30", label: "1 a 30 días", hasta: 30 },
  { value: "31-60", label: "31 a 60 días", hasta: 60 },
  { value: "61-90", label: "61 a 90 días", hasta: 90 },
  { value: "90+", label: "Más de 90 días", hasta: Infinity },
];

function tramoDe(c: Cobranza): string {
  if (c.estado !== "demorada") return c.estado;
  return TRAMOS.find((t) => c.diasVencida <= t.hasta)?.value ?? "90+";
}

/** Búsqueda y filtros: los mismos para la tabla y para las cards. */
const FILTROS: Pick<OpcionesTabla<Cobranza>, "buscarEn" | "filtros"> = {
  buscarEn: (c) => [c.comprador, c.venta],
  filtros: [
    { key: "comprador", valor: (c) => c.comprador },
    { key: "estado", valor: (c) => c.estado },
    { key: "antiguedad", valor: tramoDe },
  ],
};

const CHIP: Record<EstadoCobranza, string> = {
  cobrada: "bg-success text-success-foreground",
  por_vencer: "bg-surface text-text-secondary",
  por_acreditar: "bg-warning text-warning-foreground",
  demorada: "bg-debt text-debt-foreground",
  sin_papel: "bg-surface text-text-muted",
};

function rotulo(c: Cobranza) {
  if (c.estado === "cobrada")
    return c.asumido > 0 ? "Cobrada (asumida)" : "Cobrada";
  if (c.estado === "sin_papel") return "Sin papel";
  if (c.estado === "por_vencer")
    return c.proxima ? `Próxima cuota ${formatDate(c.proxima)}` : "Por vencer";
  if (c.estado === "por_acreditar") return "Por acreditar";
  return `Demorada hace ${c.diasVencida} ${c.diasVencida === 1 ? "día" : "días"}`;
}

const columns: Column<Cobranza>[] = [
  {
    key: "venta",
    header: "Venta",
    sortable: true,
    primary: true,
    cell: (c) => c.venta,
  },
  {
    key: "comprador",
    header: "Comprador",
    sortable: true,
    cell: (c) => c.comprador,
  },
  {
    key: "total",
    header: "A cobrar",
    numeric: true,
    sortable: true,
    ayuda:
      "La suma de las cuotas del papel: bruto menos gastos, más IVA, menos retenciones. En una consignación compartida, solo la parte del campo.",
    cell: (c) => <MoneyValue value={c.total} />,
  },
  {
    key: "saldo",
    header: "Pendiente",
    numeric: true,
    sortable: true,
    ayuda:
      "Lo que todavía no se cobró: cuotas por vencer, por acreditar o demoradas. Una cuota vencida hace más de 7 días se da por cobrada, salvo que alguien haya avisado que no entró.",
    cell: (c) => (
      <MoneyValue
        value={c.total - c.cobrado}
        tone={c.estado === "demorada" ? "debt" : "muted"}
        className="font-semibold"
      />
    ),
  },
  {
    key: "estado",
    header: "Estado",
    fullWidth: true,
    sortable: true,
    cell: (c) => (
      <span
        className={`text-body-sm inline-block rounded-sm px-3 py-1.5 font-medium ${CHIP[c.estado]}`}
      >
        {rotulo(c)}
      </span>
    ),
  },
];

export default async function CobranzasPage(
  props: PageProps<"/operaciones/cobranzas">,
) {
  const params = await props.searchParams;
  const { elegido } = await ejercicioActual(params.ejercicio);
  const rango = rangoDe(elegido);
  const COBRANZAS = await traerCobranzas(rango);
  const { dinero } = await monedaActual();

  const { filas, total, pagina, porPagina, orden } = filtrarYPaginar(
    COBRANZAS,
    params,
    {
      ...FILTROS,
      ordenables: {
        venta: (c) => c.venta,
        comprador: (c) => c.comprador,
        total: (c) => c.total,
        saldo: (c) => c.total - c.cobrado,
        estado: (c) => c.diasVencida,
      },
    },
  );

  // Las cards se calculan sobre lo que muestra la tabla con los filtros
  // puestos, no sobre todo: filtrar por un comprador responde "cuánto me
  // debe este" sin otra tabla.
  const { filas: FILTRADAS } = filtrarYPaginar(COBRANZAS, params, {
    ...FILTROS,
    paginar: false,
  });
  const hayFiltro = FILTRADAS.length !== COBRANZAS.length;

  const conPapel = FILTRADAS.filter((c) => c.estado !== "sin_papel");
  const demoradas = conPapel.filter((c) => c.estado === "demorada");
  const porVencer = conPapel.filter(
    (c) => c.estado === "por_vencer" || c.estado === "por_acreditar",
  );
  const saldo = (xs: Cobranza[]) =>
    xs.reduce((a, c) => a + (c.total - c.cobrado), 0);

  const proxima = porVencer
    .map((c) => c.proxima)
    .filter((f): f is string => !!f)
    .sort()[0];

  const porTramo = TRAMOS.map((t) => ({
    ...t,
    saldo: saldo(demoradas.filter((c) => tramoDe(c) === t.value)),
  })).filter((t) => t.saldo > 0);
  const masVieja = demoradas.reduce((a, c) => Math.max(a, c.diasVencida), 0);
  const asumido = conPapel.reduce((a, c) => a + c.asumido, 0);

  // Concentración: quién tiene más saldo abierto (por vencer + demorado).
  const porComprador = new Map<string, { saldo: number; ventas: number }>();
  for (const c of conPapel) {
    const abierto = c.total - c.cobrado;
    if (abierto <= 0) continue;
    const x = porComprador.get(c.comprador) ?? { saldo: 0, ventas: 0 };
    x.saldo += abierto;
    x.ventas += 1;
    porComprador.set(c.comprador, x);
  }
  const principal = [...porComprador.entries()].sort(
    (a, b) => b[1].saldo - a[1].saldo,
  )[0];
  const saldoAbierto = saldo(conPapel);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            className={CARD}
            label="Por cobrar"
            value={dinero(saldo(porVencer))}
            unit={
              porVencer.length
                ? `${porVencer.length} ${porVencer.length === 1 ? "venta" : "ventas"} · próxima cuota ${proxima ? formatDate(proxima) : "—"}`
                : "Sin cuotas por vencer"
            }
            ayuda="Cuotas que todavía no vencieron o vencieron hace menos de 7 días (se esperan acreditar). Pasado ese margen se dan por cobradas solas."
          />
          <Stat
            className={CARD}
            tone="debt"
            label="Demorado"
            value={dinero(saldo(demoradas))}
            unit={
              porTramo.length
                ? porTramo
                    .map((t) => `${t.label}: ${dinero(t.saldo)}`)
                    .join(" · ")
                : "Ninguna cuota avisada como demorada"
            }
            ayuda="Cuotas que alguien avisó que no entraron, repartidas por antigüedad. Es lo único que cuenta como deuda. Cuando entre la plata, se marca cobrada desde el detalle de la venta. Con el filtro Antigüedad se ven las ventas de cada tramo."
          />
          <Stat
            className={CARD}
            label="Mayor saldo abierto"
            value={principal ? dinero(principal[1].saldo) : "—"}
            unit={
              principal
                ? `${principal[0]} · ${formatPercent(saldoAbierto ? principal[1].saldo / saldoAbierto : 0, 0)} de lo abierto · ${principal[1].ventas} ${principal[1].ventas === 1 ? "venta" : "ventas"}`
                : "Nadie debe nada"
            }
            ayuda="El comprador con más plata sin cobrar o sin confirmar. Si concentra mucho, el riesgo es ese cliente y no el sistema. Con el filtro Comprador se ve el detalle de cada uno."
          />
          <Stat
            className={CARD}
            label={masVieja > 0 ? "Demora más larga" : "Cobrado sin confirmar"}
            value={
              masVieja > 0 ? `${formatHead(masVieja)} días` : dinero(asumido)
            }
            unit={
              masVieja > 0
                ? `Desde el vencimiento · ${FILTRADAS.length - conPapel.length} ventas sin papel`
                : `Dado por cobrado pasado el margen · ${FILTRADAS.length - conPapel.length} ventas sin papel`
            }
            ayuda="Si hay demoras: cuántos días lleva la más vieja. Si no: cuánto se dio por cobrado sin que nadie lo confirme (no hace falta hacerlo). Las ventas sin papel salen solo de la planilla: no tienen cuotas y no cuentan como deuda."
          />
        </div>
        {hayFiltro && (
          <p className="text-caption text-text-muted">
            Las cards muestran solo lo filtrado: {FILTRADAS.length} de{" "}
            {COBRANZAS.length} ventas.
          </p>
        )}
      </div>

      <DataTableToolbar
        busqueda={{ placeholder: "Buscar comprador o venta" }}
        filtros={[
          {
            key: "comprador",
            label: "Comprador",
            opciones: opcionesDe(COBRANZAS, (c) => c.comprador),
          },
          {
            key: "estado",
            label: "Estado",
            opciones: [
              { value: "demorada", label: "Demorada" },
              { value: "por_acreditar", label: "Por acreditar" },
              { value: "por_vencer", label: "Por vencer" },
              { value: "cobrada", label: "Cobrada" },
              { value: "sin_papel", label: "Sin papel" },
            ],
          },
          {
            key: "antiguedad",
            label: "Antigüedad",
            opciones: TRAMOS.map((t) => ({ value: t.value, label: `Demorada ${t.label}` })),
          },
        ]}
      />

      <DataTable
        columns={columns}
        rows={filas}
        rowKey={(c) => c.id}
        rowHref={(c) => c.href}
        orden={orden}
        pagination={
          <Pagination
            page={pagina}
            pageSize={porPagina}
            total={total}
            unidad="cobranzas"
          />
        }
        empty={
          <EmptyState
            icon={RiWalletLine}
            title="No hay cobranzas que coincidan con la búsqueda"
            hint="Probá con otro comprador o limpiá los filtros."
          />
        }
      />
    </div>
  );
}
