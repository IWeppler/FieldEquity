import { RiArrowRightLine, RiErrorWarningLine } from "@remixicon/react";
import Link from "next/link";

import { StatRow, Stat } from "@/components/primitives/stat-strip";
import { DataTable, type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { MoneyValue } from "@/components/primitives/money-value";
import { HaciendaChart } from "@/components/charts/hacienda-chart";
import {
  CintaRetorno,
  CeldaRetorno,
} from "@/components/dashboard/cinta-retorno";
import {
  Panel,
  PanelVacio,
  PiePanel,
  Seccion,
} from "@/components/dashboard/panel";
import {
  FilaProporcion,
  BarraApilada,
} from "@/components/dashboard/fila-proporcion";
import { Atribucion } from "@/components/dashboard/atribucion";
import { ProducirOAlquilar } from "@/components/dashboard/producir-o-alquilar";
import { PerfilDeRiesgo, Sensibilidad } from "@/components/dashboard/posicion";
import { NotaEjercicio } from "@/components/dashboard/nota-ejercicio";
import { EvolucionPatrimonial } from "@/components/dashboard/evolucion-patrimonial";
import {
  ComposicionPatrimonio,
  type ParteDelPatrimonio,
} from "@/components/dashboard/composicion-patrimonio";
import {
  traerEvolucionPatrimonial,
  traerIngresosPorEjercicio,
  traerLiquidez,
} from "@/lib/datos/patrimonio";
// import { IngresosEjercicio } from "@/components/dashboard/ingresos-ejercicio";
import { superficieDelPeriodo } from "@/lib/superficie";
import { traerStockHoy } from "@/lib/datos/hacienda";
import { traerCobranzas } from "@/lib/datos/operaciones";
import { parametroDe } from "@/lib/parametros-categoria";
import { puedeEscribir, sesionActual } from "@/lib/supabase/servidor";
import { monedaActual } from "@/lib/moneda-servidor";
import { serieDeRetornos } from "@/lib/datos/cierre";
import { traerPanel } from "@/lib/datos/panel";
import { ejercicioActual } from "@/lib/datos/ejercicio-elegido";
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
import { formatDate, formatHead, formatKg, formatPercent } from "@/lib/format";

/**
 * Superficie del Inversor.
 *
 * Responde una sola pregunta arriba de todo —- cuánto rindió el capital —- en
 * términos comparables contra cualquier otra inversión. El capital incluye la
 * tierra: medir el retorno contra el ganado solo lo multiplica por cinco.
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

/**
 * Card suelta de KPI: borde y radio propios, como los paneles. Sin fondo: el de
 * la página alcanza, y así Retiros conserva su tono de deuda.
 */
const CARD_KPI = "border-border rounded-lg border";

/** Verdes de la escala secuencial, para la composición del ganado. */
const TONOS_GANADO = [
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
    header: "Bruto",
    numeric: true,
    ayuda: "Antes de comisión, IVA y retenciones.",
    cell: (v) => <MoneyValue value={v.total} className="font-semibold" />,
  },
];

export default async function DashboardPage(props: PageProps<"/dashboard">) {
  const params = await props.searchParams;

  // `dinero` sigue el switch —- solo para cifras del período corriente.
  // `dolares` lo ignora: todo lo que atraviesa el tiempo se reporta en dólares.
  const { dinero, dolares, precioPorKg, moneda, fuente } = await monedaActual();

  const { ejercicios, elegido } = await ejercicioActual(params.ejercicio);

  const [panel, serie, stockHoy, saldosLiquidez, cobranzas, { rol }] =
    await Promise.all([
      traerPanel(elegido),
      serieDeRetornos(),
      traerStockHoy(),
      traerLiquidez(),
      traerCobranzas(null),
      sesionActual(),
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
    cabezasVendidas,
    campos,
    usos,
  } = panel;

  const cabezasEnStock = stock.reduce((a, f) => a + f.cabezas, 0);
  const gastoOperativo = cierre?.gastoOperativo ?? 0;
  const retiros = cierre?.retiros ?? 0;
  const totalVentas = cierre?.ventas ?? 0;
  const valorCampo = valorDeLosCampos(campos);

  /* ------------------------------------------------ patrimonio de hoy */

  // Todo "hoy", independiente del ejercicio elegido arriba: el patrimonio es
  // una foto del presente. La hacienda es el stock de hoy (último conteo más
  // lo que pasó después) a precio de referencia.
  const haciendaHoy = stockHoy.filas.length
    ? stockHoy.filas.reduce((a, f) => {
        const precio =
          panel.precios.find((p) => p.categoria === f.categoria)?.usdPorKg ?? 0;
        const peso =
          f.pesoPromedio || parametroDe(f.categoria, panel.parametros).pesoKg;
        return a + Math.max(f.hoy, 0) * peso * precio;
      }, 0)
    : null;
  const liquidezUsd = saldosLiquidez.length
    ? saldosLiquidez.reduce((a, l) => a + l.usd, 0)
    : null;
  const cobrosPendientes = cobranzas
    .filter((c) => c.estado !== "sin_papel" && c.estado !== "cobrada")
    .reduce((a, c) => a + (c.total - c.cobrado), 0);

  const partesPatrimonio: ParteDelPatrimonio[] = [
    {
      clave: "campos",
      label: "Campos",
      usd: valorCampo || null,
      detalle: `${formatHead(campos.reduce((a, c) => a + (c.hectareas ?? 0), 0))} ha a la última tasación`,
    },
    {
      clave: "hacienda",
      label: "Hacienda",
      usd: haciendaHoy,
      detalle:
        haciendaHoy === null
          ? "Falta un conteo"
          : "Stock de hoy a precio de referencia",
    },
    // {
    //   clave: "liquidez",
    //   label: "Liquidez",
    //   usd: liquidezUsd,
    //   detalle:
    //     liquidezUsd === null
    //       ? "Caja y bancos: todavía no hay saldos cargados"
    //       : `${saldosLiquidez.length} ${saldosLiquidez.length === 1 ? "cuenta" : "cuentas"} · último saldo del ${formatDate(saldosLiquidez.map((l) => l.fecha).sort().at(-1)!)}`,
    // },
    {
      clave: "cobros",
      label: "Cobros pendientes",
      usd: cobrosPendientes || null,
      detalle: cobrosPendientes
        ? "Cuotas de ventas que todavía no entraron"
        : "Nada pendiente de cobro",
    },
  ];
  const [evolucion, ingresos] = await Promise.all([
    traerEvolucionPatrimonial({ campos: valorCampo, hacienda: haciendaHoy }),
    traerIngresosPorEjercicio(ejercicios, (desde, hasta) =>
      superficieDelPeriodo(usos, desde, hasta, campos),
    ),
  ]);

  // Producción entre dos conteos, con las ventas, compras y gastos de ese
  // lapso: la misma cuenta que Hacienda › Producción.
  const ventana = panel.produccionVentana;
  const produccion = produccionDelEjercicio(
    ventana
      ? {
          parametros,
          stock: ventana.stockFinal,
          kilosVendidos: ventana.kilosVendidos,
          kilosComprados: ventana.kilosComprados,
          gastoOperativo: ventana.gastoOperativo,
          inventarioInicial: ventana.inventarioInicial,
          hectareasGanaderas: ventana.hectareas,
        }
      : {
          parametros,
          stock,
          kilosVendidos: 0,
          kilosComprados: 0,
          gastoOperativo: 0,
          inventarioInicial: null,
          hectareasGanaderas: superficie.ganadera,
        },
  );
  const kgHaPorAnio =
    ventana && produccion.kilosPorHectarea !== null && ventana.dias > 0
      ? (produccion.kilosPorHectarea * 365) / ventana.dias
      : null;
  // El margen de la franja de arriba es del ejercicio: ventas y gasto del
  // mismo período, no los de la ventana entre conteos.
  const costoPorKiloVendidoEjercicio =
    kilosVendidos > 0 ? gastoOperativo / kilosVendidos : null;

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
      label: "Ventas",
      monto: totalVentas,
      color: "bg-chart-scale-05",
      oscuro: true,
      detalle: `${formatKg(kilosVendidos, { unit: false, decimals: 0 })} kg · ${formatHead(cabezasVendidas)} cabezas`,
    },
    {
      label: "Alquiler",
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
      label: "Egresos",
      monto: gastoOperativo,
      color: "bg-text-secondary",
      oscuro: true,
      detalle: "Lo que costó producir",
    },
    {
      label: "Retiros",
      monto: retiros,
      color: "bg-debt-foreground",
      oscuro: true,
      detalle: "Salieron en efectivo",
    },
    {
      label: "Quedó",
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
  const ganado = [...stock].sort((a, b) => b.cabezas - a.cabezas);
  const escalaDelPrecio = Math.max(
    ...precioRealizado.map((p) => p.usdPorKg),
    0.01,
  );
  const gastoTotal = gastoPorRubro.reduce((a, g) => a + g.monto, 0);
  const ventasDelEjercicio = ventas.reduce((a, v) => a + v.total, 0);
  const margenPorKilo =
    kilosVendidos > 0 && costoPorKiloVendidoEjercicio !== null
      ? totalVentas / kilosVendidos - costoPorKiloVendidoEjercicio
      : null;

  return (
    // Dos ritmos: 20px entre paneles de un mismo grupo, 40px entre grupos. Con
    // una sola distancia para todo, los títulos de sección no alcanzaban a
    // separar nada.
    <div className="flex flex-col gap-10">
      {/* La respuesta, sin título: lo primero que se ve no necesita rótulo. */}
      <div className="flex flex-col gap-5">
        <NotaEjercicio
          etiqueta={elegido?.etiqueta ?? ""}
          nota={elegido?.nota ?? null}
        />

        {/* Lo que falta, arriba de todo: es más útil que un número a medias sin
          aviso, y es lo que evita que alguien discuta una cifra incompleta. */}
        {panel.faltantes.length > 0 && (
          // Tono warning y no gris: en gris se confundía con la nota del
          // ejercicio, y es lo único de la pantalla que cambia cómo leer todo
          // lo demás. El link va subrayado porque está dentro de una oración y
          // el color solo no alcanza para distinguirlo.
          <div className="bg-warning text-warning-foreground flex items-start gap-3 rounded-lg px-4 py-3">
            <RiErrorWarningLine
              size={18}
              aria-hidden
              className="mt-0.5 shrink-0"
            />
            <p className="text-body-sm">
              El ejercicio {elegido?.etiqueta} está incompleto: falta{" "}
              <strong className="font-semibold">
                {panel.faltantes.join(", ")}
              </strong>
              . El resultado y el retorno quedan vacíos hasta que se cargue.{" "}
              <Link
                href="/ejercicios"
                className="font-medium underline underline-offset-2"
              >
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
            ayuda={
              <>
                <p>
                  Cuánto ganó el capital en el ejercicio, como porcentaje de lo
                  que valía al empezar (campo + hacienda).
                </p>
                <p>
                  Suma tres cosas: el resultado de la ganadería, el alquiler
                  cobrado y lo que se valorizó la tierra según tasación. Va en
                  dólares para poder compararlo con otros años y con otras
                  inversiones.
                </p>
              </>
            }
            hint={
              capitalInicial
                ? `sobre un capital inicial de ${dolares(capitalInicial)} · ganadería, alquiler y tierra`
                : "Falta el capital de apertura para poder medir un retorno"
            }
          />
          <CeldaRetorno
            label="Patrimonio · en USD"
            value={patrimonio !== null ? dolares(patrimonio) : "—"}
            ayuda="Lo que vale todo al cierre: los campos a la última tasación más la hacienda del conteo de cierre, valuada a precio de mercado."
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
            ayuda="El retorno promedio de los ejercicios ya cerrados, para saber si este año fue bueno o malo comparado con lo normal del campo."
            hint={
              promedio !== null
                ? `Promedio de ${serie.length} cerrado${serie.length === 1 ? "" : "s"} · el mejor, ${formatPercent(volatilidad.mejor)} · el peor, ${formatPercent(volatilidad.peor)}`
                : "Ningún ejercicio cerrado todavía. Cerralos en Ejercicios para poder comparar."
            }
          />
        </CintaRetorno>

        {/* Cuatro cards separadas y no una franja: son cifras que se leen de a
          una y se comparan entre sí, no una fila de terminal.

          Van pegadas a la cinta y no debajo de los gráficos de patrimonio: la
          cinta dice cuánto rindió el capital y estas cuatro dicen de dónde
          salió ese número en el ejercicio. Separadas por dos gráficos, había
          que scrollear para unir la respuesta con su explicación.

          Una columna en celular: en pesos, "$ 123.456.789" a 24px no entra
          en media pantalla, y el nowrap de Stat lo sacaba por el costado. */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            className={CARD_KPI}
            label="Resultado de la operación"
            value={resultado !== null ? dinero(resultado) : "—"}
            unit="Antes de retiros y sin el alquiler"
            ayuda="Ventas de hacienda, más la hacienda que creció en el campo, menos lo que costó producir. No descuenta los retiros de la familia ni suma el alquiler: mide solo la ganadería."
          />
          <Stat
            className={CARD_KPI}
            label="Ventas"
            value={dinero(totalVentas)}
            unit={`${formatKg(kilosVendidos, { unit: false, decimals: 0 })} kg · ${formatHead(cabezasVendidas)} cab · ${margenPorKilo !== null ? `${precioPorKg(margenPorKilo)} de margen` : "sin margen calculable"}`}
            ayuda="El bruto de las ventas del ejercicio (kilos por precio), antes de comisión e IVA. El margen por kilo es el precio promedio menos lo que costó producir cada kilo vendido."
          />
          <Stat
            className={CARD_KPI}
            label="Gastos e inversiones"
            value={dinero(gastoOperativo)}
            deltaInverted
            unit="Lo que costó producir y lo que se invirtió"
            ayuda="Todo lo que salió para el campo: gastos del día a día y las inversiones (el rubro Inversiones del presupuesto). No incluye los retiros de la familia. Hoy sale del presupuesto mensual (PLAN LML FINANCIERO), no de facturas; en Operaciones › Cuenta particular hay una estimación del gasto real que sugiere que el presupuesto se queda corto."
          />
          {/* Los retiros van con su propio número y no colgados del gasto: son
            plata que sale del campo para la familia, no un costo de producir.
            Decir "sin retiros" al lado de la cifra de retiros era una
            contradicción escrita. */}
          <Stat
            className={CARD_KPI}
            tone="debt"
            label="Retiros"
            value={dinero(retiros)}
            ayuda="Plata que salió del campo para la familia. No es un costo de producir, por eso va aparte del gasto."
            unit={
              resultado
                ? `${formatPercent(retiros / resultado, 0)} del resultado`
                : "Salieron para la familia"
            }
          />
        </div>
      </div>

      <Seccion
        id="seccion-patrimonio"
        titulo="Patrimonio"
        descripcion="Cuánto vale todo, cómo cambió y de qué está hecho hoy."
      >
        {/* Cuánto vale todo y cómo cambió, con su propio período; al lado, de
              qué está hecho hoy. */}
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <EvolucionPatrimonial puntos={evolucion} />
          <ComposicionPatrimonio
            partes={partesPatrimonio}
            editable={puedeEscribir(rol)}
          />
        </div>
      </Seccion>

      {/* <IngresosEjercicio filas={ingresos} /> */}

      <Seccion
        id="seccion-ejercicio"
        titulo="El ejercicio"
        descripcion="De dónde vino la plata, a dónde fue y si convenía producir o alquilar el campo."
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel
            nivel={3}
            label="Origen y destino de la plata"
            aside={moneda === "USD" ? "en USD" : "en pesos"}
            ayuda="A la izquierda, de dónde vino la plata del ejercicio; a la derecha, a dónde fue. Las dos columnas suman lo mismo."
            bodyClassName="contents"
          >
            <Atribucion origen={origen} destino={destino} lecturas={lecturas} />
          </Panel>

          <ProducirOAlquilar
            comparacion={comparacion}
            cobros={renta.cobros}
            dinero={dinero}
          />
        </div>
      </Seccion>

      <Seccion
        id="seccion-hacienda"
        titulo="Hacienda y producción"
        descripcion="Cuánto produce el campo, con qué rodeo y a qué precio se vende."
      >
        <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
          {/* El eje Y no arranca en cero: con una banda tan angosta, el cero
                aplasta cinco años de historia en una franja fina. Se aclara en el
                encabezado para que nadie lea la pendiente como si fuera absoluta. */}
          <Panel
            nivel={3}
            label={`Hacienda · ${serieHacienda.length} conteo${serieHacienda.length === 1 ? "" : "s"}`}
            aside="eje recortado al rango"
            ayuda={
              <>
                <p>
                  Un punto por cada conteo de existencias. Entre conteo y conteo
                  no hay datos: la línea es un puente, no una medición.
                </p>
                <p>
                  <strong>Kilos en pie</strong> es lo que produce el campo y no
                  mezcla terneros con vacas. <strong>Valor USD</strong> es esa
                  hacienda a precios de referencia: puede subir sin que haya más
                  animales. <strong>Cabezas</strong> es lo que se contó.
                </p>
                <p>
                  El eje no arranca en cero para que se vea la variación: la
                  pendiente se exagera.
                </p>
              </>
            }
            bodyClassName="min-h-0 flex-1 p-1"
          >
            {/* Un punto por conteo, sin interpolar. Con menos de dos no hay serie
                  que dibujar, y dibujarla igual sería inventar una tendencia. */}
            {serieHacienda.length >= 2 ? (
              <HaciendaChart serie={serieHacienda} />
            ) : (
              <PanelVacio>
                Hace falta más de un conteo de existencias para ver cómo
                evolucionó la hacienda. Se cargan en Hacienda › Stock.
              </PanelVacio>
            )}
          </Panel>

          {/* h-full: en fila con el gráfico de hacienda, la grilla de 2×2 se
                estira al alto del gráfico en vez de dejar un hueco abajo. */}
          <div className="border-border overflow-hidden rounded-lg border">
            <StatRow cols={2} className="h-full">
              <Stat
                label="Producción por hectárea"
                ayuda="Kilos producidos entre los dos últimos conteos (vendidos en ese lapso, más lo que creció el rodeo, menos lo comprado) dividido las hectáreas ganaderas, llevado a un año para poder comparar."
                value={
                  kgHaPorAnio !== null
                    ? `${formatKg(kgHaPorAnio, { unit: false, decimals: 0 })} kg/ha/año`
                    : "—"
                }
                unit={
                  ventana && kgHaPorAnio !== null
                    ? `Entre el ${formatDate(ventana.desde)} y el ${formatDate(ventana.hasta)}`
                    : "Hacen falta dos conteos cercanos"
                }
              />
              <Stat
                label="Carga animal"
                ayuda="Equivalentes vaca por hectárea: los animales del campo pasados a vacas adultas, sobre la superficie ganadera. Se compara con la receptividad, lo que el campo aguanta."
                value={`${produccion.cargaPorHectarea.toFixed(2)} EV/ha`}
                unit={
                  receptividad.evHa
                    ? `${formatPercent(produccion.cargaPorHectarea / receptividad.evHa, 0)} de lo que aguanta`
                    : `${formatHead(Math.round(produccion.equivalentesVaca))} EV · falta la receptividad`
                }
              />
              <Stat
                label="Ternero por vaca entorada"
                ayuda="Kilos de ternero destetado por cada vaca que se echó al toro. Necesita el tacto y el destete del año: sin esos datos queda vacío. Se piden desde el Calendario."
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
                ayuda="Gasto del negocio dividido los kilos producidos. El de abajo divide por los kilos que efectivamente se vendieron."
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
            nivel={3}
            label="Ganado"
            aside={`${formatHead(cabezasEnStock)} cabezas`}
            ayuda="Composición de la hacienda según el último conteo cargado."
            bodyClassName="flex flex-col px-4 pt-4 pb-1"
          >
            {ganado.length > 0 ? (
              <>
                <BarraApilada
                  partes={ganado.map((fila, i) => ({
                    label: fila.categoria,
                    proporcion: fila.cabezas / cabezasEnStock,
                    color: TONOS_GANADO[Math.min(i, TONOS_GANADO.length - 1)],
                  }))}
                />
                <div className="mt-3 flex flex-1 flex-col [&>*]:flex-1">
                  {ganado.map((fila) => (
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
              <PanelVacio sinMargenLateral>
                No hay ningún conteo de existencias cargado.
              </PanelVacio>
            )}
          </Panel>

          <Panel
            nivel={3}
            label="Precio realizado"
            aside={elegido ? `ejercicio ${elegido.etiqueta}` : ""}
            ayuda="Precio promedio por kilo cobrado en el ejercicio, por categoría, en USD. La vaca va atenuada porque es descarte, no el producto del campo."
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
                      // La vaca es descarte del ganado, no producción vendida: la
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
              <PanelVacio>Sin ventas cargadas en este ejercicio.</PanelVacio>
            )}
          </Panel>

          <Panel
            nivel={3}
            label="Exposición"
            ayuda="Riesgos de lo vendido: cuotas que alguien avisó que no entraron (las demás se dan por cobradas a los 7 días de vencer) y cuánto depende el campo de un solo comprador. Abajo, en qué se va el gasto: los cuatro rubros más grandes."
            bodyClassName="contents"
          >
            <div className="border-border bg-debt border-b px-4 py-4">
              <p className="text-label text-debt-foreground uppercase">
                Cobros demorados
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

            {/* La ayuda prometía la dependencia de un solo comprador y el panel no
                  la mostraba. Se compara contra el total de las ventas de la
                  tabla, no contra el cierre: las dos cifras salen de la misma
                  lista y así la proporción no mezcla fuentes. */}
            {exposicion.compradorPrincipal && ventasDelEjercicio > 0 && (
              <div className="border-border border-b px-4 py-4">
                <p className="text-label text-text-muted mb-2 uppercase">
                  Comprador principal
                </p>
                <FilaProporcion
                  label={exposicion.compradorPrincipal}
                  labelWidth="w-24"
                  proporcion={
                    exposicion.ventasDelPrincipal / ventasDelEjercicio
                  }
                  trailing={formatPercent(
                    exposicion.ventasDelPrincipal / ventasDelEjercicio,
                    0,
                  )}
                />
                <p className="text-caption text-text-muted mt-1">
                  {exposicion.operacionesDelPrincipal} de{" "}
                  {exposicion.operacionesTotales} ventas del ejercicio
                </p>
              </div>
            )}

            {/* Con rótulo propio: sin él, la lista de rubros quedaba colgada
                  debajo de los cobros demorados como si fuera parte de esa cifra. */}
            {gastoPorRubro.length > 0 && (
              <div className="px-4 py-4">
                <p className="text-label text-text-muted mb-2 uppercase">
                  Gasto por rubro
                </p>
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
            )}
          </Panel>
        </div>

        <div>
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h3 className="text-h3 text-text-primary">Últimas ventas</h3>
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
      </Seccion>

      <Seccion
        id="seccion-riesgo"
        titulo="Riesgo"
        descripcion="Qué pasa con el retorno si cambia el precio, y cuánto varió en los años cerrados."
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <Sensibilidad escenarios={escenarios} dolares={dolares} />
          <PerfilDeRiesgo
            v={volatilidad}
            efectivo={efectivo}
            dolares={dolares}
          />
        </div>
      </Seccion>
    </div>
  );
}
