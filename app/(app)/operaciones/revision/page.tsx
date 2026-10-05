import Link from "next/link";
import { RiArrowRightLine, RiFileSearchLine } from "@remixicon/react";

import { Panel } from "@/components/dashboard/panel";
import { BotonImprimir } from "@/components/operaciones/detalle-acciones";
import { SubirEnLote } from "@/components/operaciones/subir-en-lote";
import { DataTable, type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { StatRow, Stat } from "@/components/primitives/stat-strip";
import {
  cruzar,
  estadoDe,
  gastosDe,
  ROTULO_ESTADO,
  traerLiquidaciones,
  type EstadoRevision,
  type Liquidacion,
} from "@/lib/datos/liquidaciones";
import {
  traerCuentaParticular,
  ventasEnLaCuenta,
} from "@/lib/datos/cuenta-particular";
import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";
import { formatARS, formatDate, formatHead, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Planilla contra papel, en una sola pantalla.
 *
 * Es la tabla que reemplaza al Excel de control: cada liquidación con lo que
 * dijo la planilla, lo que dice el comprobante y qué no coincide. Arriba, lo
 * que hay que preguntarle al campo, listo para imprimir y llevar.
 */

export const dynamic = "force-dynamic";

const TONO: Record<EstadoRevision, string> = {
  coincide: "bg-success text-success-foreground",
  diferencias: "bg-danger text-danger-foreground",
  no_esta_en_planilla: "bg-warning text-warning-foreground",
  otro_titular: "bg-info text-info-foreground",
  compartida: "bg-warning text-warning-foreground",
};

function Chip({ estado }: { estado: EstadoRevision }) {
  return (
    <span
      className={cn(
        "text-caption inline-block rounded-sm px-2 py-1 font-medium whitespace-nowrap",
        TONO[estado],
      )}
    >
      {ROTULO_ESTADO[estado]}
    </span>
  );
}

/** "Bruto: planilla $X, papel $Y" para lo que no coincide. */
function resumenDiferencias(l: Liquidacion): string {
  const cruces = cruzar(l).filter((c) => c.difiere);
  if (cruces.length === 0) return "";
  return cruces.map((c) => c.rotulo.toLowerCase()).join(", ");
}

const columnas: Column<Liquidacion>[] = [
  {
    key: "venta",
    header: "Liquidación",
    primary: true,
    cell: (l) => (
      <span className="flex flex-col gap-0.5">
        <span>
          {formatDate(l.fechaOperacion)} · {l.numero}
        </span>
        <span className="text-caption text-text-muted">
          {l.consignataria ?? "Consignataria sin identificar"} ·{" "}
          {l.remate ?? "—"}
        </span>
      </span>
    ),
  },
  {
    key: "estado",
    header: "Estado",
    ayuda:
      "Coincide: la planilla dice lo mismo que el papel. Con diferencias: al menos un número no coincide (se ven en el detalle). Compartida: el papel tiene más cabezas que las del campo. A nombre de otro: el titular no es la sociedad.",
    cell: (l) => <Chip estado={estadoDe(l)} />,
  },
  {
    key: "difiere",
    header: "Qué no coincide",
    fullWidth: true,
    cell: (l) => {
      const r = resumenDiferencias(l);
      return r ? (
        <span className="text-body-sm text-danger-foreground">{r}</span>
      ) : (
        <span className="text-text-muted">—</span>
      );
    },
  },
  {
    key: "cabezas",
    header: "Cabezas",
    numeric: true,
    cell: (l) => <span data-numeric>{formatHead(l.cabezas ?? 0)}</span>,
  },
  {
    key: "bruto",
    header: "Bruto",
    numeric: true,
    ayuda: "El bruto del papel, en pesos.",
    cell: (l) => <span data-numeric>{formatARS(l.bruto)}</span>,
  },
];

export default async function RevisionPage() {
  const supabase = await crearClienteServidor();
  const [liqs, movs, sinPapel, pendientesCalendario, subidos, { rol }] = await Promise.all([
    traerLiquidaciones(),
    traerCuentaParticular(),
    supabase
      .from("ventas")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .is("liquidacion_id", null),
    supabase
      .from("eventos_campo")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .eq("estado", "pedir_dato"),
    supabase.storage.from("comprobantes").list("", { limit: 1000 }),
    sesionActual(),
  ]);

  // Qué papeles ya están en el bucket. El número de la liquidación está
  // cargado aunque falte el archivo: acá se ve cuáles faltan subir.
  const enBucket = new Set((subidos.data ?? []).map((o) => o.name));
  const esperados = [
    ...new Set(liqs.map((l) => l.archivo).filter((a): a is string => !!a)),
  ];
  const faltan = esperados.filter((a) => !enBucket.has(a));

  const estados = liqs.map((l) => ({ l, e: estadoDe(l) }));
  const cuenta = (e: EstadoRevision) => estados.filter((x) => x.e === e).length;
  const preguntas = liqs.filter((l) => l.pregunta);
  const cruzadas = estados.filter(
    (x) =>
      x.e === "otro_titular" ||
      x.e === "compartida" ||
      cruzar(x.l).some((c) => c.campo === "cabezas" && c.difiere),
  );
  const haciendaEnCuenta = ventasEnLaCuenta(movs);

  // Consignatarias: lo que cobra cada una sobre el bruto. Solo papeles de la
  // sociedad; la de Jorge no se mezcla.
  const porConsignataria = new Map<
    string,
    { n: number; bruto: number; gastos: number }
  >();
  for (const { l, e } of estados) {
    if (e === "otro_titular") continue;
    const k = l.consignataria ?? "Sin identificar";
    const x = porConsignataria.get(k) ?? { n: 0, bruto: 0, gastos: 0 };
    x.n += 1;
    x.bruto += l.bruto;
    x.gastos += gastosDe(l);
    porConsignataria.set(k, x);
  }

  const ventasSinPapel = sinPapel.count ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="border-border overflow-hidden rounded-md border print:hidden">
        <StatRow cols={4}>
          <Stat
            label="Liquidaciones cargadas"
            value={formatHead(liqs.length)}
            unit={`${ventasSinPapel} ventas sin papel`}
            ayuda="Comprobantes de consignataria cargados con su desglose. Las ventas sin papel salen solo de la planilla y no se pueden verificar."
          />
          <Stat
            label="Coinciden con la planilla"
            value={formatHead(cuenta("coincide"))}
            unit={`de ${liqs.length}`}
          />
          <Stat
            label="Con diferencias"
            value={formatHead(cuenta("diferencias") + cuenta("compartida"))}
            unit={`${cuenta("no_esta_en_planilla")} no están en la planilla`}
            ayuda="El sistema siempre toma el número del papel. Las diferencias quedan anotadas para corregir la planilla o preguntar."
          />
          <Stat
            label="Preguntas para el campo"
            value={formatHead(preguntas.length + (pendientesCalendario.count ?? 0))}
            unit={`${preguntas.length} de ventas · ${pendientesCalendario.count ?? 0} del calendario`}
          />
        </StatRow>
      </div>

      {faltan.length > 0 && (
        <Panel
          label="Papeles sin subir"
          aside={`${esperados.length - faltan.length} de ${esperados.length} subidos`}
          className="print:hidden"
          ayuda="Los números de cada liquidación ya están cargados; falta el archivo original (foto o PDF) para poder verlo desde el detalle de la venta. Se reconocen por el nombre con el que están en la carpeta."
        >
          <div className="flex flex-col gap-3 px-4 py-4">
            <p className="text-caption text-text-secondary">
              Faltan: {faltan.join(", ")}
            </p>
            {puedeEscribir(rol) ? (
              <SubirEnLote esperados={esperados} />
            ) : (
              <p className="text-body-sm text-text-secondary">
                Solo un administrador puede subir los papeles.
              </p>
            )}
          </div>
        </Panel>
      )}

      <Panel
        label="Para preguntarle al campo"
        aside={<BotonImprimir />}
        ayuda="Lo que no se puede resolver mirando los papeles. Imprimilo o mandalo; cuando Nicolás conteste, anotá la respuesta en el detalle de cada venta y la pregunta sale de la lista."
      >
        {preguntas.length > 0 ? (
          <ol className="divide-border divide-y">
            {preguntas.map((l) => (
              <li key={l.id} className="flex flex-col gap-1 px-4 py-3">
                <Link
                  href={`/operaciones/liquidaciones/${l.id}`}
                  className="text-body-sm text-text-primary hover:text-accent-text font-semibold"
                >
                  {formatDate(l.fechaOperacion)} · {l.numero} ·{" "}
                  {[...new Set(l.lineas.map((x) => x.categoria))].join(", ") ||
                    l.titular}
                </Link>
                <p className="text-body-sm text-text-secondary">{l.pregunta}</p>
              </li>
            ))}
            <li className="flex flex-col gap-1 px-4 py-3">
              <Link
                href="/operaciones/cuenta-particular"
                className="text-body-sm text-text-primary hover:text-accent-text font-semibold"
              >
                Cuenta particular E.W
              </Link>
              <p className="text-body-sm text-text-secondary">
                ¿Qué es el ingreso de $4.000.000 sin fecha al final de la
                planilla (fila 435)? ¿Y la cuota de marzo 2025 ($2.899.871) que
                dice “ya saldado pero faltó anotar”?
              </p>
            </li>
            {(pendientesCalendario.count ?? 0) > 0 && (
              <li className="px-4 py-3">
                <Link
                  href="/calendario"
                  className="text-body-sm text-accent-text inline-flex items-center gap-1"
                >
                  {pendientesCalendario.count} datos que faltan en el
                  calendario (destetes, tactos, sanidad)
                  <RiArrowRightLine size={15} aria-hidden />
                </Link>
              </li>
            )}
          </ol>
        ) : (
          <p className="text-body-sm text-text-secondary px-4 py-4">
            No hay preguntas pendientes.
          </p>
        )}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Panel
          label="A nombre de otro, compartidas o con cabezas distintas"
          aside={`${cruzadas.length} papeles`}
          ayuda="Hay dos campos administrados por la misma persona: La Medialuna y Don Pancho (sociedad, E.W) y El Manantial (J.W). Acá van las ventas donde la información se puede cruzar: papeles a nombre de otro, consignaciones compartidas y papeles donde la planilla anota otra cantidad de cabezas."
        >
          <ul className="divide-border divide-y">
            {cruzadas.map(({ l, e }) => {
              const propias = l.lineas.reduce((a, x) => a + x.cabezas, 0);
              const planilla = l.planilla?.filas.reduce(
                (a, f) => a + (f.cabezas ?? 0),
                0,
              );
              return (
                <li key={l.id} className="flex flex-col gap-1 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/operaciones/liquidaciones/${l.id}`}
                      className="text-body-sm text-text-primary hover:text-accent-text font-semibold"
                    >
                      {formatDate(l.fechaOperacion)} · {l.numero}
                    </Link>
                    <Chip estado={e} />
                  </div>
                  <p className="text-caption text-text-secondary">
                    A nombre de {l.titular}. Papel: {formatHead(l.cabezas ?? 0)}{" "}
                    cab · campo: {formatHead(propias)} cab
                    {planilla !== undefined && ` · planilla: ${formatHead(planilla)} cab`}
                  </p>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel
          label="Hacienda que pasa por la cuenta particular"
          aside={`${haciendaEnCuenta.length} movimientos`}
          ayuda="Ventas o consumos de animales que aparecen en la cuenta particular de E.W y no en la planilla de ventas. Varias dicen que se vendieron a nombre de J.W. Se detectan por el texto del concepto: son para preguntar, no un registro."
        >
          <ul className="divide-border divide-y">
            {haciendaEnCuenta.map((m) => (
              <li key={m.id} className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                <span className="text-body-sm text-text-primary">
                  {m.concepto}
                  <span className="text-caption text-text-muted block">
                    {formatDate(m.fecha)} · fila {m.fila}
                  </span>
                </span>
                <span data-numeric className="text-body-sm whitespace-nowrap">
                  {formatARS(m.ingreso || -m.egreso)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel
        label="Consignatarias"
        aside="sobre el bruto, papeles de la sociedad"
        ayuda="Cuánto se llevó cada consignataria en comisión, compensación y cargos, sobre el bruto de lo que remató. Sirve para compararlas. El remate (Rosgan, feria) no es la consignataria: por Rosgan liquidan varias."
      >
        <table className="w-full border-collapse">
          <thead>
            <tr className="text-label text-text-muted uppercase">
              <th className="border-border border-b px-4 py-2 text-left">Consignataria</th>
              <th className="border-border border-b px-3 py-2 text-right">Papeles</th>
              <th className="border-border border-b px-3 py-2 text-right">Bruto</th>
              <th className="border-border border-b px-4 py-2 text-right">Gastos</th>
            </tr>
          </thead>
          <tbody className="text-body-sm">
            {[...porConsignataria.entries()]
              .sort((a, b) => b[1].bruto - a[1].bruto)
              .map(([k, x]) => (
                <tr key={k} className="border-border border-b last:border-b-0">
                  <td className="px-4 py-2">{k}</td>
                  <td data-numeric className="px-3 py-2 text-right">{x.n}</td>
                  <td data-numeric className="px-3 py-2 text-right">{formatARS(x.bruto)}</td>
                  <td data-numeric className="px-4 py-2 text-right">
                    {formatPercent(x.bruto ? x.gastos / x.bruto : 0)}
                    <span className="text-caption text-text-muted block">
                      {formatARS(x.gastos)}
                    </span>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </Panel>

      <div>
        <h2 className="text-h3 text-text-primary mb-3">Todas las liquidaciones</h2>
        <DataTable
          columns={columnas}
          rows={liqs}
          rowKey={(l) => l.id}
          rowHref={(l) => `/operaciones/liquidaciones/${l.id}`}
          empty={
            <EmptyState
              icon={RiFileSearchLine}
              title="Cargá la primera liquidación"
              hint="Se cargan desde el papel de la consignataria."
            />
          }
        />
      </div>
    </div>
  );
}
