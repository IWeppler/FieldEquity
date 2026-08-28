import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { DataTable, type Column } from "@/components/primitives/data-table";
import { DataTableToolbar } from "@/components/primitives/data-table-toolbar";
import { Pagination } from "@/components/primitives/pagination";
import { StatStrip, StatRow, Stat } from "@/components/primitives/stat-strip";
import type { FilaDestete, FilaPrenez } from "@/lib/datos/hacienda";
import { CadenaReproductiva } from "@/components/hacienda/cadena-reproductiva";
import { ProduccionComprometida } from "@/components/hacienda/produccion-comprometida";
import { existenciasComprometidas } from "@/lib/proyeccion";
import { cadenaReproductiva, produccionDelEjercicio } from "@/lib/agronomia";
import { monedaActual } from "@/lib/moneda-servidor";
import { traerPanel } from "@/lib/datos/panel";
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
  const panel = await traerPanel(elegido);
  const {
    prenez: PRENEZ,
    destete: DESTETE,
    stock,
    parametros,
    precioRealizado,
    superficie,
    receptividad,
    nacidos,
    kilosVendidos,
    kilosComprados,
    inventarioInicial,
    cierre,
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

  const produccion = produccionDelEjercicio({
    parametros,
    stock,
    kilosVendidos,
    kilosComprados,
    gastoOperativo: cierre?.gastoOperativo ?? 0,
    inventarioInicial,
    hectareasGanaderas: superficie.ganadera,
  });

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
      <StatStrip>
        <StatRow cols={4}>
          <Stat
            label="Producción por hectárea"
            value={
              produccion.kilosPorHectarea !== null
                ? `${formatKg(produccion.kilosPorHectarea, { unit: false, decimals: 1 })} kg/ha`
                : "—"
            }
            unit={
              produccion.kilos !== null
                ? `${formatKg(produccion.kilos, { unit: false, decimals: 0 })} kg en ${formatHead(superficie.ganadera)} ha ganaderas${superficie.cambioEnElPeriodo ? " (ponderadas por días)" : ""}`
                : "Falta el conteo de apertura: sin él la producción se estimaría"
            }
          />
          {/* La carga sola no dice nada: 0,83 EV/ha es mucho o poco según lo
              que el campo aguante. Con receptividad cargada se lee como
              porcentaje de uso. */}
          <Stat
            label="Carga animal"
            value={`${produccion.cargaPorHectarea.toFixed(2)} EV/ha`}
            unit={
              receptividad.evHa
                ? `${formatPercent(produccion.cargaPorHectarea / receptividad.evHa, 0)} de lo que aguanta · receptividad ${receptividad.evHa.toFixed(2)} EV/ha`
                : `${formatHead(Math.round(produccion.equivalentesVaca))} EV · falta cargar la receptividad`
            }
          />
          <Stat
            label="Eficiencia de stock"
            value={
              produccion.eficienciaDeStock !== null
                ? formatPercent(produccion.eficienciaDeStock, 1)
                : "—"
            }
            unit="Kilos producidos por kilo mantenido"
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
                : "Sin ventas en el ejercicio"
            }
          />
        </StatRow>
        {/* La fórmula a la vista, con los números de este ejercicio. Si falta
            el inventario de apertura no se estima: se dice qué falta y dónde
            se carga. */}
        <p className="border-border text-caption text-text-muted border-t px-4 py-2 lg:px-5">
          {produccion.variacionInventario !== null ? (
            <>
              Producción = vendido{" "}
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
              kg comprados.
            </>
          ) : (
            <>
              Falta el conteo de apertura del ejercicio: sin él no hay contra
              qué medir cuánto engordó el rodeo, y la producción no se puede
              calcular sin inventarla. Se carga en Hacienda › Existencias.
            </>
          )}
        </p>
      </StatStrip>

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
        />

        <DataTable
          columns={prenezCols}
          rows={prenez.filas}
          rowKey={(r) => r.lote}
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
        />

        <DataTable
          columns={desteteCols}
          rows={destete.filas}
          rowKey={(r) => r.lote}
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
