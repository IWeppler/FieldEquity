import { traerParametrosSistema } from "@/lib/datos/catalogos";
import { HubImportacion } from "@/components/importacion/hub-importacion";
import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";

/**
 * El hub de importación: un solo lugar donde entra todo lo que viene de una
 * planilla.
 *
 * Una pantalla, un modelo de importación y varias plantillas —- ventas,
 * compras, gastos, movimientos, tacto y destete. Lo que cambia entre ellas son
 * las columnas, no el procedimiento: bajar el formato, llenarlo, subirlo,
 * revisar la vista previa y recién ahí confirmar.
 */
export default async function ImportarPage() {
  const supabase = await crearClienteServidor();
  const { rol } = await sesionActual();

  const sistema = await traerParametrosSistema();

  const [categorias, potreros, rubros, ejercicios, lotes] = await Promise.all([
    supabase
      .from("categorias_hacienda")
      .select("nombre")
      .is("deleted_at", null)
      .order("orden"),
    supabase
      .from("potreros")
      .select("nombre")
      .is("deleted_at", null)
      .order("nombre"),
    supabase
      .from("categorias_gasto")
      .select("nombre")
      .is("deleted_at", null)
      .order("nombre"),
    supabase
      .from("ejercicios")
      .select("etiqueta, nota")
      .is("deleted_at", null)
      .order("etiqueta", { ascending: false }),
    supabase
      .from("importaciones")
      .select("id, tipo, archivo, filas, estado, created_at, revertida_at")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <HubImportacion
      catalogos={{
        categorias: (categorias.data ?? []).map((c) => c.nombre),
        potreros: (potreros.data ?? []).map((p) => p.nombre),
        rubros: (rubros.data ?? []).map((r) => r.nombre),
      }}
      ejercicios={ejercicios.data ?? []}
      mesDeInicio={sistema.mesInicioEjercicio}
      lotes={lotes.data ?? []}
      puedeImportar={puedeEscribir(rol)}
    />
  );
}
