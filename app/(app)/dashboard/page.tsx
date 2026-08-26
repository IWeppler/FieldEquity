import { RiArrowRightLine } from "@remixicon/react";
import Link from "next/link";

import { StatRow, Stat } from "@/components/primitives/stat-strip";
import { DataTable, type Column } from "@/components/primitives/data-table";
import { MoneyValue } from "@/components/primitives/money-value";
import { HaciendaChart } from "@/components/charts/hacienda-chart";
import { EstadoEjercicio } from "@/components/dashboard/estado-ejercicio";
import {
  CintaRetorno,
  CeldaRetorno,
} from "@/components/dashboard/cinta-retorno";
import { Panel, PiePanel } from "@/components/dashboard/panel";
import {
  FilaProporcion,
  BarraApilada,
} from "@/components/dashboard/fila-proporcion";
import { Atribucion } from "@/components/dashboard/atribucion";
import { ProducirOAlquilar } from "@/components/dashboard/producir-o-alquilar";
import {
  DescomposicionDelRetorno,
  PanelLiquidez,
  PerfilDeRiesgo,
  Sensibilidad,
} from "@/components/dashboard/posicion";
import { NotaEjercicio } from "@/components/dashboard/nota-ejercicio";
import {
  RENTA_REFERENCIA_USD_HA,
  EJERCICIO,
  EJERCICIOS,
  EXPOSICION,
  GASTOS_POR_RUBRO,
  HACIENDA_TRIMESTRAL,
  PRECIO_REALIZADO,
  RESULTADO_EJERCICIO,
  RETORNO_POR_EJERCICIO,
  STOCK,
  VENTAS,
} from "@/lib/fixtures";
import { monedaActual } from "@/lib/moneda-servidor";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { resumenDelEjercicio, valorDelCampo } from "@/lib/ejercicio";
import {
  descomposicionDelRetorno,
  liquidezDelPatrimonio,
  rendimientoEnEfectivo,
  sensibilidadAlPrecio,
  volatilidadHistorica,
} from "@/lib/inversor";
import {
  cadenaReproductiva,
  producirOAlquilar,
  produccionDelEjercicio,
} from "@/lib/agronomia";
import { formatDate, formatHead, formatKg, formatPercent } from "@/lib/format";

/**
 * Superficie del Inversor.
 *
 * Responde una sola pregunta arriba de todo —- cuánto rindió el capital —- en
 * términos comparables contra cualquier otra inversión, porque quien la lee
 * viene de finanzas y no del campo. El capital incluye la tierra: medir el
 * retorno contra el rodeo solo lo multiplica por cinco.
 *
 * Debajo, la misma cifra abierta: de dónde salió el resultado, cómo viene el
 * rodeo y qué riesgo quedó abierto. Nada de esto se lee sin saber de cuándo es
 * el dato, así que la fecha del último cierre abre la pantalla.
 */

/**
 * Nada de ISR acá.
 *
 * La página lee la sesión (para la nota y el rol) y la cookie de moneda, así
 * que una versión cacheada se arma SIN sesión: Supabase devuelve cero filas por
 * RLS, no hay cotización y todos los importes del server salen en dólares,
 * mientras el layout —- que sí se renderiza por request —- los muestra en pesos.
 * Esa mezcla es exactamente el bug de "algunos KPI en USD y otros en $".
 */
export const dynamic = "force-dynamic";

const escalaDelPrecio = Math.max(...PRECIO_REALIZADO.map((p) => p.usdPorKg));
const kilosVendidos = PRECIO_REALIZADO.reduce((a, p) => a + p.kilos, 0);
const gastoTotal = GASTOS_POR_RUBRO.reduce((a, g) => a + g.monto, 0);
const cabezasEnStock = STOCK.reduce((a, r) => a + r.cabezas, 0);

/** Verdes de la escala secuencial, para la composición del rodeo. */
const TONOS_RODEO = [
  "var(--chart-scale-05)",
  "var(--chart-scale-04)",
  "var(--chart-scale-03)",
  "var(--chart-scale-02)",
  "var(--chart-scale-01)",
  "var(--border)",
];

type Venta = (typeof VENTAS)[number];

const columnasVenta: Column<Venta>[] = [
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
      <span data-numeric>
        {formatKg(v.kilos, { unit: false, decimals: 0 })}
      </span>
    ),
  },
  {
    key: "precio",
    header: "Por kilo",
    numeric: true,
    cell: (v) => (
      <span data-numeric>{v.precioPorKg.toLocaleString("es-AR")}</span>
    ),
  },
  {
    key: "total",
    header: "Total",
    numeric: true,
    cell: (v) => <MoneyValue value={v.total} className="font-semibold" />,
  },
];

export default async function DashboardPage() {
  // `dinero` sigue el switch —- solo para cifras del período corriente, que
  // son las que el Administrador reconoce de sus planillas.
  //
  // `dolares` ignora el switch a propósito: todo lo que atraviesa el tiempo se
  // reporta en dólares. Un retorno nominal en pesos, con la inflación
  // argentina, puede ser una pérdida grande en términos reales, y comparar un
  // ejercicio en pesos contra otros medidos en dólares —- en la misma
  // pantalla—- es comparar cosas distintas.
  const { dinero, dolares, precioPorKg, moneda, fuente } = await monedaActual();

  // La nota se escribe al cargar los datos; acá solo se lee.
  const supabase = await crearClienteServidor();
  const { data: ejercicio } = await supabase
    .from("ejercicios")
    .select("etiqueta, nota")
    .eq("etiqueta", EJERCICIO.etiqueta)
    .is("deleted_at", null)
    .maybeSingle();

  const r = resumenDelEjercicio();
  const produccion = produccionDelEjercicio();
  const cadena = cadenaReproductiva();
  // El margen bruto del ejercicio es el resultado de la operación: ventas menos
  // gasto del negocio más la hacienda que quedó en el campo.
  const comparacion = producirOAlquilar(r.resultado, RENTA_REFERENCIA_USD_HA);

  // El campo leído como posición: de dónde vino el retorno, qué parte se puede
  // convertir en plata, qué le hace un movimiento de precio y qué tan repetible
  // es lo que rinde.
  const descomposicion = descomposicionDelRetorno({
    resultadoOperacion: r.resultado,
    apreciacionTierra: r.apreciacionTierra,
    capitalInicial: r.capitalInicial,
  });
  const liquidez = liquidezDelPatrimonio({
    valorCampo: valorDelCampo(),
    valorHacienda: RESULTADO_EJERCICIO.haciendaFinal,
  });
  const escenarios = sensibilidadAlPrecio({
    valorCampo: valorDelCampo(),
    valorHacienda: RESULTADO_EJERCICIO.haciendaFinal,
    resultado: r.resultado + r.apreciacionTierra,
    capitalInicial: r.capitalInicial,
  });
  const volatilidad = volatilidadHistorica(RETORNO_POR_EJERCICIO);
  const efectivo = rendimientoEnEfectivo({
    retiros: r.retiros,
    retornoTotal: r.retorno,
    capitalInicial: r.capitalInicial,
  });
  const { ventas, gastos, cabezasVendidas } = RESULTADO_EJERCICIO;

  // Ordenado de mayor a menor: la composición se lee de un barrido solo si la
  // barra apilada y la lista de abajo siguen el mismo orden.
  const rodeo = [...STOCK].sort((a, b) => b.cabezas - a.cabezas);

  return (
    <div className="flex flex-col gap-5">
      <EstadoEjercicio
        ejercicio={EJERCICIO.etiqueta}
        desde={EJERCICIO.desde}
        hasta={EJERCICIO.hasta}
        cerrado={EJERCICIO.cerrado}
        dias={r.diasDesdeElCierre}
        proximoCierre={EJERCICIO.proximoCierre}
        ejercicios={EJERCICIOS}
      />

      <NotaEjercicio
        etiqueta={EJERCICIO.etiqueta}
        nota={ejercicio?.nota ?? null}
      />

      {/* La cinta va SIEMPRE en dólares, sin importar el switch: es todo
          medición a través del tiempo. Cada porcentaje dice en qué moneda está
          medido —- un retorno sin moneda no significa nada acá. */}
      <CintaRetorno>
        <CeldaRetorno
          destacada
          label="Retorno del ejercicio · en USD"
          value={formatPercent(r.retorno)}
          delta={`${r.retornoDeltaPuntos > 0 ? "+" : ""}${(r.retornoDeltaPuntos * 100).toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} pp`}
          hint={`sobre un capital inicial de ${dolares(r.capitalInicial)} · medido en dólares, no en pesos nominales`}
        />
        <CeldaRetorno
          label="Patrimonio · en USD"
          value={dolares(r.capitalFinal)}
          delta={formatPercent(r.capitalDelta)}
          hint={`Campo ${dolares(valorDelCampo())} · hacienda ${dolares(RESULTADO_EJERCICIO.haciendaFinal)} · ${dolares(r.capitalPorHectarea)}/ha`}
        />
        <CeldaRetorno
          ultima
          label="Ejercicios anteriores · en USD"
          value={formatPercent(r.retornoPromedio)}
          hint={`Promedio de ${RETORNO_POR_EJERCICIO.length} · el anterior fue ${formatPercent(r.retornoAnterior)} · el mejor, ${formatPercent(r.retornoMejor)}`}
        />
      </CintaRetorno>

      {/* La franja de eficiencia lleva borde externo propio: no cuelga de un
          StatStrip porque acá es un bloque cerrado, no una franja continua. */}
      {/* Cuatro cifras, una fila. Con siete, las últimas tres no se leen: se
          escanean. El precio realizado y el costo por kilo tienen su propio
          panel más abajo, que es donde se los va a buscar. */}
      <div className="border-border overflow-hidden rounded-md border">
        <StatRow cols={4}>
          {/* El protagonista es el resultado de la OPERACIÓN: es el único que
              mide cómo se administró el campo. Los retiros no se le restan
              acá —- son qué hizo la familia con esa ganancia, y viven debajo
              de la línea, en la atribución. */}
          <Stat
            label="Resultado de la operación"
            value={dinero(r.resultado)}
            delta={r.resultadoDelta}
            unit="Antes de retiros"
          />
          <Stat
            label="Ventas"
            value={dinero(ventas)}
            delta={ventas / RESULTADO_EJERCICIO.ventasAnterior - 1}
          />
          <Stat
            label="Gasto del negocio"
            value={dinero(gastos)}
            delta={gastos / RESULTADO_EJERCICIO.gastosAnterior - 1}
            deltaInverted
            unit={`Sin retiros · ${dinero(r.retiros)} salieron para la familia`}
          />
          <Stat
            label="Margen por kilo"
            value={precioPorKg(r.margenPorKilo)}
            unit={`${formatPercent(r.margenPorKiloRelativo)} de lo que se cobró`}
          />
        </StatRow>
        {/* Cualquier cifra tiene que decir en qué moneda está y, si son pesos,
            a qué dólar se convirtió: sin eso la primera pregunta de quien lee
            queda sin responder. */}
        <p className="border-border text-caption text-text-muted border-t px-4 py-2 lg:px-5">
          {moneda === "ARS"
            ? `Ejercicio corriente en pesos, convertidos al ${fuente ?? "oficial"}. Lo que compara ejercicios va en dólares.`
            : "Ejercicio corriente en dólares."}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Panel
          label={`Hacienda · ${HACIENDA_TRIMESTRAL.length} trimestres`}
          aside="en USD · miles"
        >
          <HaciendaChart serie={HACIENDA_TRIMESTRAL} />
        </Panel>

        <Panel label="Atribución del resultado" bodyClassName="contents">
          <Atribucion
            labelResultado="RESULTADO DE LA OPERACIÓN"
            resultado={r.resultado}
            terminos={[
              { label: "Ventas de hacienda", monto: ventas, tono: "positivo" },
              {
                label: "Gasto del negocio",
                monto: -gastos,
                tono: "negativo",
              },
              {
                label: "Más hacienda en el campo",
                monto: r.variacionHacienda,
                tono: "retenido",
              },
            ]}
            distribucion={{
              label: `Retiros de la familia · ${formatPercent(r.retirosSobreResultado, 0)} del resultado`,
              monto: -r.retiros,
            }}
            retenido={{
              label: "Quedó en el campo",
              monto: r.resultadoRetenido,
            }}
          />
          <div className="border-border grid grid-cols-2 gap-4 border-t px-4 py-3">
            <div>
              <p className="text-label text-text-muted uppercase">
                Kilos vendidos
              </p>
              <p data-numeric className="text-h2 text-text-primary mt-1.5">
                {formatKg(kilosVendidos, { unit: false, decimals: 0 })} kg
              </p>
            </div>
            <div>
              <p className="text-label text-text-muted uppercase">Cabezas</p>
              <p data-numeric className="text-h2 text-text-primary mt-1.5">
                {formatHead(cabezasVendidas)}
              </p>
            </div>
          </div>
        </Panel>
      </div>

      {/* El campo como posición de una cartera, no como reporte de campaña.
          Primero de dónde vino el retorno —- la tierra se aprecia sola —- y
          después qué parte del patrimonio es plata si mañana hace falta. */}
      <div className="grid gap-5 lg:grid-cols-2">
        <DescomposicionDelRetorno d={descomposicion} dolares={dolares} />
        <PanelLiquidez l={liquidez} dolares={dolares} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Sensibilidad escenarios={escenarios} dolares={dolares} />
        <PerfilDeRiesgo v={volatilidad} efectivo={efectivo} dolares={dolares} />
      </div>

      {/* Lo agronómico entra al dashboard del Inversor por su lado
          financiero: producir contra alquilar es una decisión de capital, y
          las tres cifras de al lado son las que explican de dónde sale ese
          margen. Sin ellas, "producir rinde 4,7×" es un número sin causa. */}
      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <ProducirOAlquilar comparacion={comparacion} dinero={dinero} />

        <div className="border-border overflow-hidden rounded-md border">
          <StatRow cols={2}>
            <Stat
              label="Producción por hectárea"
              value={`${formatKg(produccion.kilosPorHectarea, { unit: false, decimals: 0 })} kg/ha`}
              unit="Vendido más lo que quedó engordando"
            />
            <Stat
              label="Carga animal"
              value={`${produccion.cargaPorHectarea.toFixed(2)} EV/ha`}
              unit={`${formatHead(Math.round(produccion.equivalentesVaca))} equivalentes vaca`}
            />
            <Stat
              label="Ternero por vaca entorada"
              value={`${formatKg(cadena.kilosPorVacaEntorada, { unit: false, decimals: 0 })} kg`}
              unit={`Destete ${formatPercent(cadena.destete, 1)} sobre ${formatHead(cadena.entoradas)} entoradas`}
            />
            <Stat
              label="Costo por kilo producido"
              value={precioPorKg(produccion.costoPorKiloProducido)}
              unit={`${precioPorKg(produccion.costoPorKiloVendido)} por kilo vendido`}
            />
          </StatRow>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel
          label="Rodeo"
          aside={`${formatHead(cabezasEnStock)} cabezas`}
          bodyClassName="flex flex-col px-4 pt-4 pb-1"
        >
          <BarraApilada
            partes={rodeo.map((fila, i) => ({
              label: fila.categoria,
              proporcion: fila.cabezas / cabezasEnStock,
              color: TONOS_RODEO[Math.min(i, TONOS_RODEO.length - 1)],
            }))}
          />
          {/* Las categorías se reparten el alto en partes iguales: el panel es
              una composición del rodeo, así que el espacio sobrante se
              distribuye entre las filas y no queda colgando abajo. */}
          <div className="mt-3 flex flex-1 flex-col *:flex-1">
            {rodeo.map((fila) => (
              <FilaProporcion
                key={fila.categoria}
                label={fila.categoria}
                labelWidth="w-28"
                proporcion={fila.cabezas / cabezasEnStock}
                value={formatHead(fila.cabezas)}
                trailing={formatPercent(fila.cabezas / cabezasEnStock)}
              />
            ))}
          </div>
        </Panel>

        <Panel
          label="Precio realizado"
          aside={`ejercicio ${EJERCICIO.etiqueta}`}
          bodyClassName="flex flex-col"
        >
          {/* Mismo reparto que el rodeo para las categorías, pero el promedio
              ponderado queda pegado abajo de todo: es el cierre de la lista,
              no una fila más. */}
          <div className="flex flex-1 flex-col px-4 pt-3 *:flex-1">
            {PRECIO_REALIZADO.map((p) => (
              <FilaProporcion
                key={p.categoria}
                label={p.categoria}
                labelWidth="w-24"
                proporcion={p.usdPorKg / escalaDelPrecio}
                value={p.usdPorKg.toLocaleString("es-AR", {
                  minimumFractionDigits: 2,
                })}
                // La vaca es descarte del rodeo, no producción vendida: la barra
                // va atenuada para que no compita con las categorías que sí son
                // el producto del campo.
                atenuada={p.categoria === "Vaca de cría"}
              />
            ))}
          </div>
          <PiePanel
            label="Promedio ponderado"
            value={`${precioPorKg(r.precioPorKilo)} · ${formatKg(kilosVendidos, { unit: false, decimals: 0 })} kg`}
          />
        </Panel>

        <Panel label="Exposición" bodyClassName="contents">
          <div className="border-border bg-debt border-b px-4 py-3.5">
            <p className="text-label text-debt-foreground uppercase">
              Cobranza vencida
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
              <span
                data-numeric
                className="text-metric text-debt-foreground font-semibold whitespace-nowrap"
              >
                {dinero(EXPOSICION.cobranzaVencida)}
              </span>
              <span className="text-caption text-debt-foreground">
                {EXPOSICION.diasVencida} días
              </span>
            </div>
            <p className="text-caption text-debt-foreground/80 mt-1">
              {formatPercent(r.vencidoSobreVentas)} de lo vendido en el
              ejercicio · {EXPOSICION.compradorPrincipal}
            </p>
          </div>

          <div className="flex flex-col gap-3 px-4 py-3.5">
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-caption text-text-secondary">
                  Concentración de comprador
                </span>
                <span
                  data-numeric
                  className="text-body-sm text-text-primary font-semibold"
                >
                  {formatPercent(r.concentracionComprador)}
                </span>
              </div>
              <div className="bg-accent-tint mt-1.5 h-2 overflow-hidden rounded-xs">
                <div
                  className="bg-debt-foreground h-full rounded-xs"
                  style={{ width: `${r.concentracionComprador * 100}%` }}
                />
              </div>
              <p className="text-caption text-text-muted mt-1">
                {EXPOSICION.compradorPrincipal},{" "}
                {EXPOSICION.operacionesDelPrincipal} de{" "}
                {EXPOSICION.operacionesTotales} ventas
              </p>
            </div>

            <div className="border-border border-t pt-3">
              <p className="text-label text-text-muted uppercase">
                Gasto por rubro · ejercicio
              </p>
              <div className="mt-2">
                {GASTOS_POR_RUBRO.slice(0, 4).map((g) => (
                  <FilaProporcion
                    key={g.rubro}
                    label={g.rubro}
                    labelWidth="w-28"
                    proporcion={g.monto / GASTOS_POR_RUBRO[0].monto}
                    trailing={formatPercent(g.monto / gastoTotal, 0)}
                  />
                ))}
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <section>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="text-h2 text-text-primary">Ventas del ejercicio</h2>
          <Link
            href="/operaciones/ventas"
            className="text-accent-text text-caption inline-flex items-center gap-1 font-medium"
          >
            Ver las {VENTAS.length}
            <RiArrowRightLine size={15} aria-hidden />
          </Link>
        </div>
        {/* Preview, no listado: las últimas cuatro y "ver todas" al lado del
            título. Con las nueve el dashboard deja de entrar en una pantalla. */}
        <DataTable
          columns={columnasVenta}
          rows={VENTAS.slice(0, 4)}
          rowKey={(v) => `${v.fecha}-${v.categoria}`}
        />
      </section>
    </div>
  );
}
