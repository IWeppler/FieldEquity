import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { Suspense } from "react";

import { OperacionesHaciendaTabla } from "@/components/tablas/operaciones-hacienda-tabla";
import { traerCategorias, traerCompradores } from "@/lib/datos/catalogos";
import { traerOperacionesHacienda } from "@/lib/datos/operaciones";

/**
 * Compras y ventas de hacienda, en una sola tabla.
 *
 * Vive en /operaciones/ventas porque es la ruta que ya conocían los links y
 * el detalle de cada venta; las compras entran por el filtro de tipo.
 */
export default async function ComprasYVentasPage(
  props: PageProps<"/operaciones/ventas">,
) {
  const params = await props.searchParams;
  const { elegido } = await ejercicioActual(params.ejercicio);
  const rango = rangoDe(elegido);

  const [operaciones, categorias, todas, compradores] = await Promise.all([
    traerOperacionesHacienda(rango),
    traerCategorias(),
    // Todas, no solo las del ejercicio: un comprador de hace dos años es una
    // sugerencia válida.
    traerOperacionesHacienda(null),
    traerCompradores(),
  ]);

  // Compradores y vendedores que ya aparecen en operaciones o papeles. La
  // lista sale sola de lo cargado: no hay un catálogo que mantener.
  const contrapartes = [
    ...new Set(
      [
        ...todas.map((o) => o.contraparte),
        ...compradores.map((c) => c.nombre),
      ].filter((n) => n && n !== "—"),
    ),
  ].sort((a, b) => a.localeCompare(b, "es"));

  return (
    <Suspense
      fallback={
        <div className="border-border h-64 w-full animate-pulse rounded-lg border" />
      }
    >
      <OperacionesHaciendaTabla
        inicial={operaciones}
        categorias={categorias.map((c) => c.nombre)}
        contrapartes={contrapartes}
      />
    </Suspense>
  );
}
