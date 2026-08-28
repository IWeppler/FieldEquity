import { Suspense } from "react";

import {
  NavGrupos,
  Seccion,
  grupoElegido,
} from "@/components/configuracion/grupos";

import { CamposEditor } from "@/components/configuracion/campos-editor";
import { TipoCambioPanel } from "@/components/configuracion/tipo-cambio-panel";
import { CategoriasYPrecios } from "@/components/configuracion/categorias-y-precios";
import { PotrerosEditor } from "@/components/configuracion/potreros-editor";
import { ParametrosEditor } from "@/components/configuracion/parametros-editor";
import {
  CobrosEditor,
  ContratoEditor,
} from "@/components/configuracion/alquiler-editor";
import { AperturaEditor } from "@/components/configuracion/apertura-editor";
import {
  EjerciciosEditor,
  TasacionesEditor,
} from "@/components/configuracion/tasaciones-editor";
import {
  ReceptividadPorCampo,
  UsosEditor,
} from "@/components/configuracion/usos-editor";
import {
  CompradoresEditor,
  RubrosEditor,
} from "@/components/configuracion/catalogos-editor";
import { traerEjercicios } from "@/lib/datos/ejercicios";
import { equivalentesVaca } from "@/lib/agronomia";
import {
  traerCampos,
  traerCompradores,
  traerReceptividades,
  traerRubrosGasto,
  traerUsos,
  traerCategorias,
  traerParametros,
  traerParametrosSistema,
  traerPotreros,
  traerPreciosReferencia,
  traerTasaciones,
} from "@/lib/datos/catalogos";
import { traerStock } from "@/lib/datos/hacienda";
import { traerCobros, traerContratos } from "@/lib/datos/alquiler";
import { superficieGanaderaHoy } from "@/lib/superficie";
import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";

/**
 * Todo lo que se configura acá es un parámetro del negocio, no una preferencia
 * de la app: los potreros son el destino de cada movimiento, las categorías son
 * el eje de todo el stock y el valor de la tierra entra en el capital contra el
 * que se mide el retorno. Por eso se edita en el lugar donde se lee, sin
 * pantallas de alta aparte.
 *
 * Está partida en grupos porque trece secciones seguidas en una columna no se
 * leen: el corte es por pregunta —- qué tierra hay, qué hacienda, cómo se mide
 * la plata, qué dice el contrato, cómo se ordenan las campañas —- y junta lo
 * que se toca junto. Cambiar un campo casi siempre implica revisar su uso y su
 * tasación, así que los tres viven en la misma pantalla.
 */
export default async function ConfiguracionPage(
  props: PageProps<"/configuracion">,
) {
  const params = await props.searchParams;
  const grupo = grupoElegido(params.seccion);
  const supabase = await crearClienteServidor();
  const { rol } = await sesionActual();
  // Todo sale de la base: lo que se edita acá es lo mismo que valida la
  // importación, así que no puede haber dos listas distintas.
  const [
    campos,
    categorias,
    potreros,
    parametros,
    sistema,
    stock,
    rubros,
    compradores,
    ejercicios,
    usos,
    receptividades,
    contratos,
    cobros,
    preciosReferencia,
    tasaciones,
  ] = await Promise.all([
    traerCampos(),
    traerCategorias(),
    traerPotreros(),
    traerParametros(),
    traerParametrosSistema(),
    traerStock(),
    traerRubrosGasto(),
    traerCompradores(),
    traerEjercicios(),
    traerUsos(),
    traerReceptividades(),
    traerContratos(),
    traerCobros(),
    traerPreciosReferencia(),
    traerTasaciones(),
  ]);
  const fuente = sistema.fuenteConversion;
  // La ganadera de HOY sale del historial de uso, no de restar alquiladas al
  // total: un campo entero alquilado no aparecía en esa resta.
  const haGanaderas = superficieGanaderaHoy(usos);
  const cargaActual =
    haGanaderas > 0 ? equivalentesVaca(stock, parametros) / haGanaderas : 0;

  // La última cotización de cada casa: una fila por fuente, la más reciente.
  const { data: cotizaciones } = await supabase
    .from("tipo_cambio")
    .select("fuente, valor_ars_usd, compra, fecha, actualizado_at")
    .is("deleted_at", null)
    .order("fecha", { ascending: false });

  // Vienen de más nueva a más vieja. Se recorren al revés porque en un Map la
  // última asignación gana: así, para cada fuente, queda la más reciente.
  const ultimaPorFuente = [
    ...new Map(
      (cotizaciones ?? [])
        .slice()
        .reverse()
        .map((c) => [c.fuente, c] as const),
    ).values(),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <NavGrupos activo={grupo.id} />
        <p className="text-body-sm text-text-secondary mt-3">
          {grupo.descripcion}
        </p>
      </div>

      {grupo.id === "campo" && (
        <div className="flex flex-col gap-5">
          <Seccion
            titulo="Campos"
            descripcion="Toda la tierra es propia y es el capital contra el que se mide el retorno. La superficie que sostiene hacienda sale del uso, acá abajo."
          >
            <CamposEditor inicial={campos} />
          </Seccion>

          <Seccion
            titulo="Uso de los campos"
            descripcion="Qué campo sostuvo hacienda y desde cuándo. Es el denominador de todo lo agronómico: con un campo alquilado adentro del total, la carga y los kilos por hectárea salen casi a la mitad de lo real."
          >
            <UsosEditor
              campos={campos.map((c) => ({
                id: c.id,
                nombre: c.nombre,
                hectareas: c.hectareas,
              }))}
              inicial={usos.map((u, i) => ({
                id: `uso-${i}`,
                establecimientoId: u.establecimientoId,
                campo: u.campo,
                desde: u.desde,
                hasta: u.hasta,
                uso: u.uso,
                superficieHa: u.superficieHa,
                canonUsdHa: u.canonUsdHa,
              }))}
            />
          </Seccion>

          <Seccion
            titulo="Tasación de la tierra"
            descripcion="Cuánto vale la hectárea de cada campo y desde cuándo. Es historial: el capital con el que abre un ejercicio sale de la tasación vigente ese día, no de la de hoy."
          >
            <TasacionesEditor
              campos={campos.map((c) => ({
                id: c.id,
                nombre: c.nombre,
                hectareas: c.hectareas,
              }))}
              inicial={tasaciones.map((t) => ({
                id: t.id,
                establecimientoId: t.establecimientoId,
                campo: t.campo,
                fecha: t.fecha,
                valorPorHectarea: t.valorPorHectarea,
                fuente: t.fuente,
              }))}
            />
          </Seccion>

          <Seccion
            titulo="Receptividad"
            descripcion={`Cuántos equivalentes vaca por hectárea aguanta cada campo. Con ${cargaActual.toFixed(2)} EV/ha de carga hoy, es el indicador de riesgo más importante del módulo de hacienda.`}
          >
            <ReceptividadPorCampo
              campos={campos.map((c) => ({
                id: c.id,
                nombre: c.nombre,
                receptividadEvHa: receptividades.get(c.id) ?? null,
              }))}
            />
          </Seccion>

          <Seccion
            titulo="Potreros"
            descripcion="Opcionales: sirven para saber dónde está la hacienda, no para calcular. Ninguna cifra depende de esta lista."
          >
            {/* El editor lee el orden de la URL con useSearchParams, así que la
                página se prerenderiza sin él y la tabla entra en el cliente. */}
            <Suspense
              fallback={
                <div className="border-border h-48 w-full animate-pulse rounded-lg border" />
              }
            >
              <PotrerosEditor
                inicial={potreros.map((p) => ({
                  id: p.id,
                  nombre: p.nombre,
                  hectareas: p.hectareas ?? 0,
                }))}
              />
            </Suspense>
          </Seccion>
        </div>
      )}

      {grupo.id === "hacienda" && (
        <div className="flex flex-col gap-5">
          <CategoriasYPrecios
            inicial={categorias}
            preciosIniciales={preciosReferencia}
          />

          <Seccion
            titulo="Parámetros por categoría"
            descripcion="Peso promedio y equivalente vaca. De acá salen los kilos de inventario —- y con ellos la producción, que no es lo mismo que lo vendido —- y la carga animal."
          >
            <ParametrosEditor
              inicial={parametros}
              categorias={categorias}
              stock={stock}
              hectareas={haGanaderas}
            />
          </Seccion>
        </div>
      )}

      {grupo.id === "plata" && (
        <div className="flex flex-col gap-5">
          <Seccion
            titulo="Rubros de gasto"
            descripcion="Cada rubro dice dos cosas: si el gasto corre aunque no se venda una cabeza, y si es del negocio o un retiro del dueño. La segunda decide si la rentabilidad de la operación se lee bien."
          >
            <RubrosEditor inicial={rubros} />
          </Seccion>

          <Seccion
            titulo="Compradores"
            descripcion="Como texto libre, cada forma de escribir un nombre era un cliente distinto y la concentración de comprador salía repartida entre fantasmas."
          >
            <CompradoresEditor inicial={compradores} />
          </Seccion>

          <Seccion
            titulo="Tipo de cambio"
            descripcion="Toda cifra en dólares del sistema se convierte con esta cotización. Elegí con qué casa: es una decisión del negocio y queda guardada."
          >
            <TipoCambioPanel
              cotizaciones={ultimaPorFuente}
              fuente={fuente}
              puedeActualizar={puedeEscribir(rol)}
            />
          </Seccion>
        </div>
      )}

      {grupo.id === "alquiler" && (
        <div className="flex flex-col gap-5">
          <Seccion
            titulo="Contrato"
            descripcion="El canon son kilos de mercadería por hectárea, no un importe: vale lo que valga el maíz el día de cada cobro. Esto es también lo que se compara contra el margen de la ganadería."
          >
            <ContratoEditor
              contrato={contratos[0] ?? null}
              campos={campos.map((c) => ({
                id: c.id,
                nombre: c.nombre,
                hectareas: c.hectareas,
              }))}
              fuentePorDefecto={sistema.fuentePrecioCommodity}
            />
          </Seccion>

          <Seccion
            titulo="Cobros"
            descripcion="Cada cobro con el precio de la mercadería de ese día y su fuente. Los dos cobros de un año pueden caer a precios muy distintos: se guardan por separado y no se promedian."
          >
            <CobrosEditor
              contrato={contratos[0] ?? null}
              cobros={cobros}
              fuentePorDefecto={sistema.fuentePrecioCommodity}
            />
          </Seccion>
        </div>
      )}

      {grupo.id === "ejercicios" && (
        <div className="flex flex-col gap-5">
          <Seccion
            titulo="Calendario"
            descripcion="Con qué mes abre la campaña y las fechas de cada ejercicio. Julio a junio es lo habitual, pero depende del establecimiento."
          >
            <EjerciciosEditor
              ejercicios={ejercicios.map((e) => ({
                etiqueta: e.etiqueta,
                desde: e.desde,
                hasta: e.hasta,
                cerradoAl: e.cerradoAl,
              }))}
              mesDeInicio={sistema.mesInicioEjercicio}
            />
          </Seccion>

          <Seccion
            titulo="Capital de apertura"
            descripcion="Con qué tierra y qué hacienda arranca cada campaña. Es contra esto que se mide el retorno, y sin esto no se puede separar lo que rindió la gestión de lo que se apreció el campo solo."
          >
            <AperturaEditor ejercicios={ejercicios} />
          </Seccion>
        </div>
      )}
    </div>
  );
}
