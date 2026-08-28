import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { Suspense } from "react";

import { MovimientosTabla } from "@/components/tablas/movimientos-tabla";
import { traerCategorias, traerPotreros } from "@/lib/datos/catalogos";
import { traerMovimientos } from "@/lib/datos/hacienda";

/**
 * La tabla vive en el cliente porque acá se carga: la fila nueva tiene que
 * aparecer, buscarse y ordenarse sin ir al servidor, que todavía no tiene dónde
 * guardarla. El orden y los filtros siguen viajando en la URL.
 */
export default async function MovimientosPage(
  props: PageProps<"/hacienda/movimientos">,
) {
  const params = await props.searchParams;
  const { elegido } = await ejercicioActual(params.ejercicio);
  const rango = rangoDe(elegido);

  const [movimientos, categorias, potreros] = await Promise.all([
    traerMovimientos(rango),
    traerCategorias(),
    traerPotreros(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="border-border h-64 w-full animate-pulse rounded-lg border" />
      }
    >
      <MovimientosTabla
        inicial={movimientos}
        categorias={categorias.map((c) => c.nombre)}
        potreros={potreros.map((p) => p.nombre)}
      />
    </Suspense>
  );
}
