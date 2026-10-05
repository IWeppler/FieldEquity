import { Seccion } from "@/components/configuracion/grupos";
import { TipoCambioPanel } from "@/components/configuracion/tipo-cambio-panel";
import { CategoriasYPrecios } from "@/components/configuracion/categorias-y-precios";
import { ParametrosEditor } from "@/components/configuracion/parametros-editor";
import {
  traerCategorias,
  traerParametros,
  traerParametrosSistema,
  traerPreciosReferencia,
  traerUsos,
} from "@/lib/datos/catalogos";
import { traerStock } from "@/lib/datos/hacienda";
import { superficieGanaderaHoy } from "@/lib/superficie";
import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";

/**
 * Ajustes: lo poco que no sale de los datos.
 *
 * Todo lo demás se deduce de lo que se carga —- compras, ventas, conteos,
 * egresos—: los compradores de las ventas, los rubros del select del gasto,
 * la tierra de la ficha de cada campo. Acá queda con qué dólar se convierte y
 * a qué precio y peso se valúa la hacienda cuando no hay una venta o una
 * pesada que lo diga.
 */
export default async function AjustesPage() {
  const supabase = await crearClienteServidor();
  const [categorias, parametros, sistema, precios, stock, usos, { rol }] =
    await Promise.all([
      traerCategorias(),
      traerParametros(),
      traerParametrosSistema(),
      traerPreciosReferencia(),
      traerStock(),
      traerUsos(),
      sesionActual(),
    ]);

  // La última cotización de cada casa: una fila por fuente, la más reciente.
  const { data: cotizaciones } = await supabase
    .from("tipo_cambio")
    .select("fuente, valor_ars_usd, compra, fecha, actualizado_at")
    .is("deleted_at", null)
    .order("fecha", { ascending: false });
  const ultimaPorFuente = [
    ...new Map(
      (cotizaciones ?? [])
        .slice()
        .reverse()
        .map((c) => [c.fuente, c] as const),
    ).values(),
  ];

  return (
    <div className="flex flex-col gap-5">
      <Seccion
        titulo="Dólar"
        descripcion="Toda cifra en dólares del sistema se convierte con esta cotización. Elegí con qué casa: es una decisión del negocio y queda guardada."
      >
        <TipoCambioPanel
          cotizaciones={ultimaPorFuente}
          fuente={sistema.fuenteConversion}
          puedeActualizar={puedeEscribir(rol)}
        />
      </Seccion>

      <CategoriasYPrecios inicial={categorias} preciosIniciales={precios} />

      <Seccion
        titulo="Peso de referencia por categoría"
        descripcion="Con qué peso se estiman los kilos cuando en el conteo no se pesó. De acá salen los kilos en pie del stock, la producción por hectárea y el valor de la hacienda. Cuando se pese en un conteo, manda la pesada."
      >
        <ParametrosEditor
          inicial={parametros}
          categorias={categorias}
          stock={stock}
          hectareas={superficieGanaderaHoy(usos)}
        />
      </Seccion>
    </div>
  );
}
