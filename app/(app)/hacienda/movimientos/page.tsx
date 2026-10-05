import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { Suspense } from "react";

import { MovimientosTabla } from "@/components/tablas/movimientos-tabla";
import { traerCategorias } from "@/lib/datos/catalogos";
import { traerMovimientos } from "@/lib/datos/hacienda";

/**
 * La tabla vive en el cliente porque acá se carga: el modal guarda en la base
 * y la pantalla se refresca con el movimiento nuevo. El orden y los filtros
 * viajan en la URL.
 */
export default async function MovimientosPage(
  props: PageProps<"/hacienda/movimientos">,
) {
  const params = await props.searchParams;
  const { elegido } = await ejercicioActual(params.ejercicio);
  const rango = rangoDe(elegido);

  const [movimientos, categorias] = await Promise.all([
    traerMovimientos(rango),
    traerCategorias(),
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
      />
    </Suspense>
  );
}
