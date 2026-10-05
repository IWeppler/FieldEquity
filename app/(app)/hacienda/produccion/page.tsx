import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import { Stat } from "@/components/primitives/stat-strip";

/** Card suelta de KPI, como en el dashboard. */
const CARD_KPI = "border-border rounded-lg border";
import type { FilaDestete, FilaPrenez } from "@/lib/datos/hacienda";
import { CadenaReproductiva } from "@/components/hacienda/cadena-reproductiva";
import { ProduccionComprometida } from "@/components/hacienda/produccion-comprometida";
import { existenciasComprometidas } from "@/lib/proyeccion";
import { cadenaReproductiva, produccionDelEjercicio } from "@/lib/agronomia";
import { monedaActual } from "@/lib/moneda-servidor";
import { traerPanel } from "@/lib/datos/panel";
import {
  ModalDestete,
  ModalTacto,
} from "@/components/hacienda/modales-produccion";
import { puedeEscribir, sesionActual } from "@/lib/supabase/servidor";
import { filtrarYPaginar } from "@/lib/tabla";
import { formatDate, formatHead, formatKg, formatPercent } from "@/lib/format";

type Prenez = FilaPrenez;
type Destete = FilaDestete;

const prenezCols: Column<Prenez>[] = [
  {
    key: "lote",
    header: "Lote",
    sortable: true,
    primary: true,
    cell: (r) => r.lote,
  },
  {
    key: "fecha",
    header: "Tacto",
    sortable: true,
    cell: (r) => formatDate(r.fecha),
  },
  {
    key: "diag",
    header: "Diagnosticadas",
    numeric: true,
    sortable: true,
    cell: (r) => <span data-numeric>{formatHead(r.diagnosticadas)}</span>,
  },
  {
    key: "pren",
    header: "Preñadas",
    numeric: true,
    sortable: true,
    cell: (r) => <span data-numeric>{formatHead(r.prenadas)}</span>,
  },
  {
    key: "pct",
    header: "%",
    numeric: true,
    sortable: true,
    cell: (r) => (
      <span data-numeric className="text-accent-text font-semibold">
        {formatPercent(r.prenadas / r.diagnosticadas)}
      </span>
    ),
  },
];

const desteteCols: Column<Destete>[] = [
  {
    key: "lote",
    header: "Lote",
    sortable: true,
    primary: true,
    cell: (r) => r.lote,
  },
  {
    key: "fecha",
    header: "Fecha",
    sortable: true,
    cell: (r) => formatDate(r.fecha),
  },
  {
    key: "terneros",
    header: "Terneros",
    numeric: true,
    sortable: true,
    cell: (r) => <span data-numeric>{formatHead(r.terneros)}</span>,
  },
  {
    key: "peso",
    header: "Peso prom.",
    numeric: true,
    sortable: true,
    cell: (r) => <span data-numeric>{formatKg(r.pesoPromedio)}</span>,
  },
];

export default async function ProduccionPage(
  props: PageProps<"/hacienda/produccion">,
) {
  const params = await props.searchParams;
  const { elegido } = await ejercicioActual(params.ejercicio);
  const [panel, { rol }] = await Promise.all([
    traerPanel(elegido),
    sesionActual(),
  ]);
  const editable = puedeEscribir(rol);
  const {
    prenez: PRENEZ,
    destete: DESTETE,
    stock,
    parametros,
    precioRealizado,
    superficie,
    receptividad,
    nacidos,
    produccionVentana: ventana,
    produccionFalta,
  } = panel;

  // Dos tablas en la misma pantalla: cada una con su parámetro de página y de
  // búsqueda, para que paginar preñez no mueva destete.
  const prenez = filtrarYPaginar(PRENEZ, params, {
    buscarEn: (r) => [r.lote],
    ordenables: {
      lote: (r) => r.lote,
      fecha: (r) => r.fecha,
      diag: (r) => r.diagnosticadas,
      pren: (r) => r.prenadas,
      pct: (r) => r.prenadas / r.diagnosticadas,
    },
    claveBusqueda: "q_prenez",
    clavePagina: "p_prenez",
    claveOrden: "o_prenez",
    claveDireccion: "d_prenez",
  });
  const destete = filtrarYPaginar(DESTETE, params, {
    buscarEn: (r) => [r.lote],
    ordenables: {
      lote: (r) => r.lote,
      fecha: (r) => r.fecha,
      terneros: (r) => r.terneros,
      peso: (r) => r.pesoPromedio,
    },
    claveBusqueda: "q_destete",
    clavePagina: "p_destete",
    claveOrden: "o_destete",
    claveDireccion: "d_destete",
  });

  const { dinero, precioPorKg } = await monedaActual();

  // Entre dos conteos, con las ventas, compras y gastos de ese mismo lapso.
  // Sin ventana, solo se calcula la carga con el último conteo.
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
  const meses = ventana ? Math.round(ventana.dias / 30.4) : 0;
  const porAnio =
    ventana && produccion.kilosPorHectarea !== null && ventana.dias > 0
      ? (produccion.kilosPorHectarea * 365) / ventana.dias
      : null;
  const lapso = ventana
    ? `entre el ${formatDate(ventana.desde)} y el ${formatDate(ventana.hasta)}`
    : "";

  const cadena = cadenaReproductiva({
    prenez: PRENEZ,
    destete: DESTETE,
    precios: precioRealizado,
    nacidos,
  });

  return (
    <div className="flex flex-col gap-8">
      {/* Producción, no ventas. Un campo puede vender poco y haber producido
          muchísimo porque retuvo hacienda: kg/ha es la métrica con la que este
          campo se compara contra cualquier otro del país y contra sí mismo
          entre años. */}
      {/* Cuatro cards separadas, igual que en el dashboard. */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            className={CARD_KPI}
            label="Producción por hectárea"
            ayuda="Kilos producidos entre dos conteos (vendidos en ese lapso, más lo que creció el rodeo, menos lo comprado) dividido las hectáreas ganaderas. Como los conteos no caen justo al abrir y cerrar el ejercicio, abajo se lleva a un año para poder comparar."
            value={
              produccion.kilosPorHectarea !== null
                ? `${formatKg(produccion.kilosPorHectarea, { unit: false, decimals: 1 })} kg/ha`
                : "—"
            }
            unit={
              produccion.kilos !== null && ventana
                ? `En ${meses} meses · ≈ ${formatKg(porAnio ?? 0, { unit: false, decimals: 0 })} kg/ha por año · ${formatHead(ventana.hectareas)} ha`
                : "Hacen falta dos conteos cercanos"
            }
          />
          {/* La carga sola no dice nada: 0,83 EV/ha es mucho o poco según lo
              que el campo aguante. Con receptividad cargada se lee como
              porcentaje de uso. */}
          <Stat
            className={CARD_KPI}
            label="Carga animal"
            ayuda="Equivalentes vaca por hectárea: los animales del campo pasados a vacas adultas, sobre la superficie ganadera. Se compara con la receptividad, lo que el campo aguanta."
            value={`${produccion.cargaPorHectarea.toFixed(2)} EV/ha`}
            unit={
              receptividad.evHa
                ? `${formatPercent(produccion.cargaPorHectarea / receptividad.evHa, 0)} de lo que aguanta · receptividad ${receptividad.evHa.toFixed(2)} EV/ha`
                : `${formatHead(Math.round(produccion.equivalentesVaca))} EV · falta cargar la receptividad`
            }
          />
          <Stat
            className={CARD_KPI}
            label="Eficiencia de stock"
            ayuda="Kilos producidos por cada kilo de hacienda que se mantuvo en el campo. Más alto quiere decir que el rodeo rinde más."
            value={
              produccion.eficienciaDeStock !== null
                ? formatPercent(produccion.eficienciaDeStock, 1)
                : "—"
            }
            unit="Kilos producidos por kilo mantenido"
          />
          <Stat
            className={CARD_KPI}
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
                : "Sin ventas entre los dos conteos"
            }
          />
        </div>
        {/* La fórmula a la vista, con los números y las fechas. Si no hay
            dos conteos cercanos no se estima: se dice qué falta. */}
        <p className="border-border bg-surface text-caption text-text-muted rounded-md border px-4 py-2 lg:px-5">
          {produccion.variacionInventario !== null ? (
            <>
              Producción {lapso} = vendido{" "}
              {formatKg(produccion.kilosVendidos, { unit: false, decimals: 0 })}{" "}
              kg
              {produccion.variacionInventario >= 0 ? " + " : " − "}
              {formatKg(Math.abs(produccion.variacionInventario), {
                unit: false,
                decimals: 0,
              })}{" "}
              kg de inventario −{" "}
              {formatKg(produccion.kilosComprados, {
                unit: false,
                decimals: 0,
              })}{" "}
              kg comprados
              {ventana?.stockFinal.some((f) => !f.pesoPromedio)
                ? ". Los kilos de inventario usan el peso de referencia de cada categoría: en los conteos no se pesó."
                : "."}
            </>
          ) : (
            <>{produccionFalta} Los conteos se cargan en Hacienda › Stock.</>
          )}
        </p>
      </div>

      <CadenaReproductiva cadena={cadena} dinero={dinero} />

      <ProduccionComprometida
        periodos={existenciasComprometidas({
          stock,
          prenez: PRENEZ,
          parametros,
        })}
      />

      <section>
        <h2 className="text-h2 text-text-primary mb-3">Preñez</h2>
        <DataTableToolbar
          className="mb-3"
          busqueda={{ key: "q_prenez", placeholder: "Buscar lote" }}
          paginaParam="p_prenez"
          acciones={editable ? <ModalTacto /> : undefined}
        />

        <DataTable
          columns={prenezCols}
          rows={prenez.filas}
          rowKey={(r, i) => `${r.fecha}-${r.lote}-${i}`}
          orden={prenez.orden}
          ordenParam="o_prenez"
          dirParam="d_prenez"
          pagination={
            <Pagination
              page={prenez.pagina}
              pageSize={prenez.porPagina}
              total={prenez.total}
              paramName="p_prenez"
              unidad="lotes"
            />
          }
        />
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-3">Destete</h2>
        <DataTableToolbar
          className="mb-3"
          busqueda={{ key: "q_destete", placeholder: "Buscar lote" }}
          paginaParam="p_destete"
          acciones={editable ? <ModalDestete /> : undefined}
        />

        <DataTable
          columns={desteteCols}
          rows={destete.filas}
          rowKey={(r, i) => `${r.fecha}-${r.lote}-${i}`}
          orden={destete.orden}
          ordenParam="o_destete"
          dirParam="d_destete"
          pagination={
            <Pagination
              page={destete.pagina}
              pageSize={destete.porPagina}
              total={destete.total}
              paramName="p_destete"
              unidad="lotes"
            />
          }
        />
      </section>
    </div>
  );
}
