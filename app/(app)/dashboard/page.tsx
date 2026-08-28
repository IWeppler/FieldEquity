import { RiArrowRightLine } from "@remixicon/react";
import Link from "next/link";

import { StatRow, Stat } from "@/components/primitives/stat-strip";
import { DataTable, type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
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
import { PeriodoSinCanon } from "@/components/dashboard/periodo-sin-canon";
import {
  DescomposicionDelRetorno,
  PanelLiquidez,
  PerfilDeRiesgo,
  Sensibilidad,
} from "@/components/dashboard/posicion";
import { NotaEjercicio } from "@/components/dashboard/nota-ejercicio";
import { monedaActual } from "@/lib/moneda-servidor";
import { serieDeRetornos } from "@/lib/datos/cierre";
import { traerPanel } from "@/lib/datos/panel";
import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { valorDeLosCampos } from "@/lib/campos";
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
import { diasEntre } from "@/lib/ejercicio";
import { formatDate, formatHead, formatKg, formatPercent } from "@/lib/format";

/**
 * Superficie del Inversor.
 *
 * Responde una sola pregunta arriba de todo —- cuánto rindió el capital —- en
 * términos comparables contra cualquier otra inversión. El capital incluye la
 * tierra: medir el retorno contra el rodeo solo lo multiplica por cinco.
 *
 * **Todo sale de la base.** Esta pantalla mezclaba lecturas reales con fixtures,
 * y eso era peor que mostrar datos viejos: algunos números respondían a lo
 * cargado y otros no, sin nada que los distinguiera. Ahora, cuando falta un
 * dato, el panel dice qué falta en vez de rellenar con un supuesto.
 */

/**
 * Nada de ISR acá.
 *
 * La página lee la sesión y la cookie de moneda: una versión cacheada se arma
 * SIN sesión, Supabase devuelve cero filas por RLS y los importes salen en otra
 * moneda que el resto del layout.
 */
export const dynamic = "force-dynamic";

/** Verdes de la escala secuencial, para la composición del rodeo. */
const TONOS_RODEO = [
  "var(--chart-scale-05)",
  "var(--chart-scale-04)",
  "var(--chart-scale-03)",
  "var(--chart-scale-02)",
  "var(--chart-scale-01)",
  "var(--border)",
];

type FilaVentaTabla = {
  fecha: string;
  categoria: string;
  comprador: string;
  cabezas: number;
  kilos: number;
  precioPorKg: number;
  total: number;
};

const columnasVenta: Column<FilaVentaTabla>[] = [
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
      <span data-numeric>
        {v.precioPorKg.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
      </span>
    ),
  },
  {
    key: "total",
    header: "Total",
    numeric: true,
    cell: (v) => <MoneyValue value={v.total} className="font-semibold" />,
  },
];

export default async function DashboardPage(props: PageProps<"/dashboard">) {
  const params = await props.searchParams;

  // `dinero` sigue el switch —- solo para cifras del período corriente.
  // `dolares` lo ignora: todo lo que atraviesa el tiempo se reporta en dólares.
  const { dinero, dolares, precioPorKg, moneda, fuente } = await monedaActual();

  const { ejercicios, elegido } = await ejercicioActual(params.ejercicio);

  const [panel, serie] = await Promise.all([
    traerPanel(elegido),
    serieDeRetornos(),
  ]);

  const {
    cierre,
    stock,
    parametros,
    precios,
    superficie,
    receptividad,
    renta,
    ventas,
    precioRealizado,
    gastoPorRubro,
    exposicion,
    serieHacienda,
    prenez,
    destete,
    nacidos,
    kilosVendidos,
    kilosComprados,
    inventarioInicial,
    cabezasVendidas,
    campos,
    usos,
  } = panel;

  const cabezasEnStock = stock.reduce((a, f) => a + f.cabezas, 0);
  const gastoOperativo = cierre?.gastoOperativo ?? 0;
  const retiros = cierre?.retiros ?? 0;
  const totalVentas = cierre?.ventas ?? 0;
  const valorCampo = valorDeLosCampos(campos);

  const produccion = produccionDelEjercicio({
    parametros,
    stock,
    kilosVendidos,
    kilosComprados,
    gastoOperativo,
    inventarioInicial,
    hectareasGanaderas: superficie.ganadera,
  });

  const cadena = cadenaReproductiva({
    prenez,
    destete,
    precios: precioRealizado,
    nacidos,
  });

  const comparacion = producirOAlquilar({
    precios: precioRealizado,
    margenBruto: cierre?.resultado ?? 0,
    hectareasGanaderas: superficie.ganadera,
    rentaCobrada: renta.cobrado,
    hectareasArrendadas: renta.hectareas,
    rentaIncompleta: renta.incompleto,
    cobrosEsperados: renta.cobrosEsperados,
  });

  /**
   * Cuánto se apreció la tierra mientras el campo estuvo sin canon.
   *
   * Solo se puede calcular si hay tasaciones de apertura en los ejercicios que
   * cubren ese lapso. Si no están, el panel lo dice en vez de estimar.
   */
  const sinCanon = usos.filter((u) => u.uso === "arrendado_sin_canon");
  const apreciacionSinCanon = (() => {
    if (sinCanon.length === 0) return null;
    const desde = sinCanon.reduce(
      (min, u) => (u.desde < min ? u.desde : min),
      sinCanon[0].desde,
    );
    const hasta = sinCanon.reduce(
      (max, u) => (u.hasta && u.hasta > max ? u.hasta : max),
      sinCanon[0].hasta ?? desde,
    );

    const alInicio = ejercicios.find(
      (e) => e.desde <= desde && e.hasta >= desde,
    )?.valorCampoInicial;
    const alFinal = ejercicios.find(
      (e) => e.desde <= hasta && e.hasta >= hasta,
    )?.valorCampoInicial;

    return alInicio && alFinal ? alFinal - alInicio : null;
  })();

  // El resultado y el retorno solo existen si el cierre está completo. Un
  // retorno a medias es peor que un casillero vacío.
  const resultado = cierre?.resultado ?? null;
  const capitalInicial = cierre?.capitalInicial ?? null;
  const apreciacion = cierre?.apreciacionTierra ?? null;
  const haciendaFinal = cierre?.haciendaFinal ?? null;

  // Tres fuentes: ganadería, alquiler y apreciación de la tierra.
  const retorno =
    resultado !== null && apreciacion !== null && capitalInicial
      ? (resultado + renta.cobrado + apreciacion) / capitalInicial
      : null;

  const patrimonio = haciendaFinal !== null ? valorCampo + haciendaFinal : null;

  /**
   * Origen y destino de la plata del ejercicio.
   *
   * Las dos columnas cierran por construcción: lo que quedó adentro es lo que
   * entró menos lo que se gastó y lo que se retiró. Ahí adentro hay hacienda,
   * tierra y caja juntas —- el sistema todavía no separa la caja, y decir
   * "quedó adentro" es honesto mientras no la separe.
   *
   * Una variación de hacienda negativa no es origen ni destino acá: significa
   * que se vendió stock, y esa plata ya está contada en las ventas.
   */
  const variacionHacienda = cierre?.variacionHacienda ?? 0;
  const origen = [
    {
      label: "Ventas de hacienda",
      monto: totalVentas,
      color: "bg-chart-scale-05",
      oscuro: true,
      detalle: `${formatKg(kilosVendidos, { unit: false, decimals: 0 })} kg · ${formatHead(cabezasVendidas)} cabezas`,
    },
    {
      label: "Alquiler cobrado",
      monto: renta.cobrado,
      color: "bg-chart-scale-03",
      detalle: `${renta.hectareas.toLocaleString("es-AR")} ha · ${renta.cobros.length} de ${renta.cobrosEsperados} cobros`,
    },
    {
      label: "Más hacienda en el campo",
      monto: Math.max(variacionHacienda, 0),
      color: "bg-chart-scale-02",
      detalle: "Producción que no se vendió",
    },
    {
      label: "Apreciación de la tierra",
      monto: Math.max(apreciacion ?? 0, 0),
      color: "bg-chart-scale-01",
      detalle: "Por tasación, no realizada",
    },
  ].filter((f) => f.monto > 0);

  const entrada = origen.reduce((a, f) => a + f.monto, 0);
  const quedoAdentro = Math.max(entrada - gastoOperativo - retiros, 0);
  const destino = [
    {
      label: "Egresos del negocio",
      monto: gastoOperativo,
      color: "bg-danger-foreground",
      oscuro: true,
      detalle: "Lo que costó producir",
    },
    {
      label: "Retiros",
      monto: retiros,
      color: "bg-danger-foreground/65",
      oscuro: true,
      detalle: "Salieron en efectivo",
    },
    {
      label: "Quedó adentro",
      monto: quedoAdentro,
      color: "bg-chart-scale-04",
      oscuro: true,
      detalle: "Hacienda, tierra y caja",
    },
  ].filter((f) => f.monto > 0);

  const lecturas = entrada
    ? [
        `${formatPercent(totalVentas / entrada, 0)} del ingreso vino de vender hacienda${renta.cobrado ? `, ${formatPercent(renta.cobrado / entrada, 0)} del alquiler` : ""}`,
        `${formatPercent(quedoAdentro / entrada, 0)} de lo que entró se quedó adentro`,
      ]
    : [];

  const descomposicion = descomposicionDelRetorno({
    resultadoOperacion: resultado ?? 0,
    renta: renta.cobrado,
    apreciacionTierra: apreciacion ?? 0,
    capitalInicial: capitalInicial ?? 0,
  });

  const liquidez = liquidezDelPatrimonio({
    valorCampo,
    valorHacienda: haciendaFinal ?? 0,
    parametros,
    stock,
    precios,
  });

  const escenarios = sensibilidadAlPrecio({
    valorCampo,
    valorHacienda: haciendaFinal ?? 0,
    resultado: (resultado ?? 0) + (apreciacion ?? 0),
    capitalInicial: capitalInicial ?? 0,
  });

  const volatilidad = volatilidadHistorica(serie);
  const promedio =
    serie.length > 0
      ? serie.reduce((a, x) => a + x.retorno, 0) / serie.length
      : null;

  const efectivo = rendimientoEnEfectivo({
    retiros,
    retornoTotal: retorno ?? 0,
    capitalInicial: capitalInicial ?? 0,
  });

  // Ordenado de mayor a menor: la composición se lee de un barrido solo si la
  // barra apilada y la lista de abajo siguen el mismo orden.
  const rodeo = [...stock].sort((a, b) => b.cabezas - a.cabezas);
  const escalaDelPrecio = Math.max(
    ...precioRealizado.map((p) => p.usdPorKg),
    0.01,
  );
  const gastoTotal = gastoPorRubro.reduce((a, g) => a + g.monto, 0);
  const margenPorKilo =
    kilosVendidos > 0 && produccion.costoPorKiloVendido !== null
      ? totalVentas / kilosVendidos - produccion.costoPorKiloVendido
      : null;

  return (
    <div className="flex flex-col gap-5">
      <EstadoEjercicio
        ejercicio={elegido?.etiqueta ?? "sin ejercicio"}
        desde={elegido?.desde ?? ""}
        hasta={elegido?.hasta ?? ""}
        cerrado={Boolean(elegido?.cerradoAl)}
        dias={elegido?.cerradoAl ? diasEntre(elegido.cerradoAl, new Date()) : 0}
        proximoCierre={elegido?.hasta ?? ""}
        ejercicios={ejercicios.map((e) => e.etiqueta)}
      />

      <NotaEjercicio
        etiqueta={elegido?.etiqueta ?? ""}
        nota={elegido?.nota ?? null}
      />

      {/* Lo que falta, arriba de todo: es más útil que un número a medias sin
          aviso, y es lo que evita que alguien discuta una cifra incompleta. */}
      {panel.faltantes.length > 0 && (
        <div className="border-border bg-surface rounded-md border px-4 py-3">
          <p className="text-body-sm text-text-secondary">
            El ejercicio {elegido?.etiqueta} está incompleto: falta{" "}
            <strong className="text-text-primary">
              {panel.faltantes.join(", ")}
            </strong>
            . El resultado y el retorno quedan vacíos hasta que se cargue.{" "}
            <Link href="/ejercicios" className="text-accent-text">
              Ver el cierre y los supuestos
            </Link>
          </p>
        </div>
      )}

      {/* La cinta va SIEMPRE en dólares: es todo medición a través del tiempo. */}
      <CintaRetorno>
        <CeldaRetorno
          destacada
          label="Retorno del ejercicio · en USD"
          value={retorno !== null ? formatPercent(retorno) : "—"}
          hint={
            capitalInicial
              ? `sobre un capital inicial de ${dolares(capitalInicial)} · ganadería, alquiler y tierra`
              : "Falta el capital de apertura para poder medir un retorno"
          }
        />
        <CeldaRetorno
          label="Patrimonio · en USD"
          value={patrimonio !== null ? dolares(patrimonio) : "—"}
          hint={
            patrimonio !== null
              ? `Campo ${dolares(valorCampo)} · hacienda ${dolares(haciendaFinal ?? 0)} · ${formatHead(superficie.total)} ha propias`
              : "Falta el conteo de cierre para valuar la hacienda"
          }
        />
        <CeldaRetorno
          ultima
          label="Ejercicios anteriores · en USD"
          value={promedio !== null ? formatPercent(promedio) : "—"}
          hint={
            promedio !== null
              ? `Promedio de ${serie.length} cerrado${serie.length === 1 ? "" : "s"} · el mejor, ${formatPercent(volatilidad.mejor)} · el peor, ${formatPercent(volatilidad.peor)}`
              : "Ningún ejercicio cerrado todavía. Cerralos en Ejercicios para poder comparar."
          }
        />
      </CintaRetorno>

      <div className="border-border overflow-hidden rounded-md border">
        <StatRow cols={4}>
          <Stat
            label="Resultado de la operación"
            value={resultado !== null ? dinero(resultado) : "—"}
            unit="Antes de retiros y sin el alquiler"
          />
          <Stat
            label="Ventas"
            value={dinero(totalVentas)}
            unit={`${formatKg(kilosVendidos, { unit: false, decimals: 0 })} kg · ${margenPorKilo !== null ? `${precioPorKg(margenPorKilo)} de margen` : "sin margen calculable"}`}
          />
          <Stat
            label="Gasto del negocio"
            value={dinero(gastoOperativo)}
            deltaInverted
            unit="Lo que costó producir"
          />
          {/* Los retiros van con su propio número y no colgados del gasto: son
              plata que sale del campo para la familia, no un costo de producir.
              Decir "sin retiros" al lado de la cifra de retiros era una
              contradicción escrita. */}
          <Stat
            tone="debt"
            label="Retiros"
            value={dinero(retiros)}
            unit={
              resultado
                ? `${formatPercent(retiros / resultado, 0)} del resultado`
                : "Salieron para la familia"
            }
          />
        </StatRow>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        {/* El eje Y no arranca en cero: con una banda tan angosta, el cero
            aplasta cinco años de historia en una franja fina. Se aclara en el
            encabezado para que nadie lea la pendiente como si fuera absoluta. */}
        <Panel
          label={`Hacienda · ${serieHacienda.length} conteo${serieHacienda.length === 1 ? "" : "s"}`}
          aside="en USD · eje recortado al rango"
          bodyClassName="min-h-0 flex-1 p-1"
        >
          {/* Un punto por conteo, sin interpolar. Con menos de dos no hay serie
              que dibujar, y dibujarla igual sería inventar una tendencia. */}
          {serieHacienda.length >= 2 ? (
            <HaciendaChart serie={serieHacienda} />
          ) : (
            <p className="text-body-sm text-text-secondary px-4 py-8">
              Hace falta más de un conteo de existencias para ver cómo
              evolucionó la hacienda. Se cargan en Hacienda › Existencias.
            </p>
          )}
        </Panel>

        <Panel
          label="Origen y destino de la plata"
          aside={moneda === "USD" ? "en USD" : "en pesos"}
          bodyClassName="contents"
        >
          <Atribucion origen={origen} destino={destino} lecturas={lecturas} />
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <DescomposicionDelRetorno d={descomposicion} dolares={dolares} />
        <PanelLiquidez l={liquidez} dolares={dolares} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Sensibilidad escenarios={escenarios} dolares={dolares} />
        <PerfilDeRiesgo v={volatilidad} efectivo={efectivo} dolares={dolares} />
      </div>

      <PeriodoSinCanon
        usos={usos}
        apreciacion={apreciacionSinCanon}
        dolares={dolares}
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <ProducirOAlquilar
          comparacion={comparacion}
          cobros={renta.cobros}
          dinero={dinero}
        />

        <div className="border-border overflow-hidden rounded-md border">
          <StatRow cols={2}>
            <Stat
              label="Producción por hectárea"
              value={
                produccion.kilosPorHectarea !== null
                  ? `${formatKg(produccion.kilosPorHectarea, { unit: false, decimals: 0 })} kg/ha`
                  : "—"
              }
              unit={
                produccion.kilosPorHectarea !== null
                  ? `Sobre ${formatHead(superficie.ganadera)} ha ganaderas`
                  : "Falta el conteo de apertura del ejercicio"
              }
            />
            <Stat
              label="Carga animal"
              value={`${produccion.cargaPorHectarea.toFixed(2)} EV/ha`}
              unit={
                receptividad.evHa
                  ? `${formatPercent(produccion.cargaPorHectarea / receptividad.evHa, 0)} de lo que aguanta`
                  : `${formatHead(Math.round(produccion.equivalentesVaca))} EV · falta la receptividad`
              }
            />
            <Stat
              label="Ternero por vaca entorada"
              value={
                cadena.entoradas > 0
                  ? `${formatKg(cadena.kilosPorVacaEntorada, { unit: false, decimals: 0 })} kg`
                  : "—"
              }
              unit={
                cadena.entoradas > 0
                  ? `Destete ${formatPercent(cadena.destete, 1)} sobre ${formatHead(cadena.entoradas)} entoradas`
                  : "Sin tactos cargados en el ejercicio"
              }
            />
            <Stat
              label="Costo por kilo producido"
              value={
                produccion.costoPorKiloProducido !== null
                  ? precioPorKg(produccion.costoPorKiloProducido)
                  : "—"
              }
              unit={
                produccion.costoPorKiloVendido !== null
                  ? `${precioPorKg(produccion.costoPorKiloVendido)} por kilo vendido`
                  : "Sin ventas ni conteo de apertura"
              }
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
          {rodeo.length > 0 ? (
            <>
              <BarraApilada
                partes={rodeo.map((fila, i) => ({
                  label: fila.categoria,
                  proporcion: fila.cabezas / cabezasEnStock,
                  color: TONOS_RODEO[Math.min(i, TONOS_RODEO.length - 1)],
                }))}
              />
              <div className="mt-3 flex flex-1 flex-col [&>*]:flex-1">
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
            </>
          ) : (
            <p className="text-body-sm text-text-secondary py-6">
              No hay ningún conteo de existencias cargado.
            </p>
          )}
        </Panel>

        <Panel
          label="Precio realizado"
          aside={elegido ? `ejercicio ${elegido.etiqueta}` : ""}
          bodyClassName="flex flex-col"
        >
          {precioRealizado.length > 0 ? (
            <>
              <div className="flex flex-1 flex-col px-4 pt-3 [&>*]:flex-1">
                {precioRealizado.map((p) => (
                  <FilaProporcion
                    key={p.categoria}
                    label={p.categoria}
                    labelWidth="w-24"
                    proporcion={p.usdPorKg / escalaDelPrecio}
                    value={p.usdPorKg.toLocaleString("es-AR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                    // La vaca es descarte del rodeo, no producción vendida: la
                    // barra va atenuada para que no compita con lo que sí es el
                    // producto del campo.
                    atenuada={p.categoria === "Vaca de cría"}
                  />
                ))}
              </div>
              <PiePanel
                label="Promedio ponderado"
                value={`${precioPorKg(kilosVendidos > 0 ? totalVentas / kilosVendidos : 0)} · ${formatKg(kilosVendidos, { unit: false, decimals: 0 })} kg`}
              />
            </>
          ) : (
            <p className="text-body-sm text-text-secondary px-4 py-6">
              Sin ventas cargadas en este ejercicio.
            </p>
          )}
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
                {dinero(exposicion.cobranzaVencida)}
              </span>
              {exposicion.diasVencida > 0 && (
                <span className="text-caption text-debt-foreground">
                  {exposicion.diasVencida} días
                </span>
              )}
            </div>
            <p className="text-caption text-debt-foreground/80 mt-1">
              {totalVentas > 0
                ? `${formatPercent(exposicion.cobranzaVencida / totalVentas)} de lo vendido en el ejercicio`
                : "Sin ventas en el ejercicio"}
            </p>
          </div>

          <div className="flex flex-col gap-3 px-4 py-3.5">
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-caption text-text-secondary">
                  Concentración de comprador
                </span>
                <span data-numeric className="text-body-sm text-text-primary">
                  {totalVentas > 0
                    ? formatPercent(exposicion.ventasDelPrincipal / totalVentas)
                    : "—"}
                </span>
              </div>
              <p className="text-caption text-text-muted mt-0.5">
                {exposicion.compradorPrincipal
                  ? `${exposicion.compradorPrincipal} · ${exposicion.operacionesDelPrincipal} de ${exposicion.operacionesTotales} operaciones`
                  : "Sin compradores en el ejercicio"}
              </p>
            </div>

            {gastoPorRubro.length > 0 && (
              <div>
                <p className="text-caption text-text-secondary mb-1.5">
                  Gasto por rubro
                </p>
                <div>
                  {gastoPorRubro.slice(0, 4).map((g) => (
                    <FilaProporcion
                      key={g.rubro}
                      label={g.rubro}
                      labelWidth="w-24"
                      proporcion={gastoTotal > 0 ? g.monto / gastoTotal : 0}
                      trailing={formatPercent(
                        gastoTotal > 0 ? g.monto / gastoTotal : 0,
                        0,
                      )}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </Panel>
      </div>

      <div>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="text-h3 text-text-primary">Últimas ventas</h2>
          <Link
            href="/operaciones/ventas"
            className="text-body-sm text-accent-text inline-flex items-center gap-1"
          >
            Ver todas
            <RiArrowRightLine size={15} aria-hidden />
          </Link>
        </div>

        {ventas.length > 0 ? (
          <DataTable
            columns={columnasVenta}
            rows={ventas.slice(0, 5)}
            rowKey={(v, i) => `${v.fecha}-${v.categoria}-${i}`}
          />
        ) : (
          <EmptyState
            title="Todavía no hay ventas cargadas en este ejercicio"
            hint="Se cargan desde Operaciones › Ventas o importando la planilla."
          />
        )}
      </div>
    </div>
  );
}
