import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { Suspense } from "react";

import { VentasTabla } from "@/components/tablas/ventas-tabla";
import { traerCategorias } from "@/lib/datos/catalogos";
import { traerVentas } from "@/lib/datos/operaciones";

export default async function VentasPage(
  props: PageProps<"/operaciones/ventas">,
) {
  const params = await props.searchParams;
  const { elegido } = await ejercicioActual(params.ejercicio);
  const rango = rangoDe(elegido);

  // De la base, no de fixtures: lo que importa tu papá tiene que verse acá.
  const [ventas, categorias] = await Promise.all([
    traerVentas(rango),
    traerCategorias(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="border-border h-64 w-full animate-pulse rounded-lg border" />
      }
    >
      <VentasTabla
        inicial={ventas}
        categorias={categorias.map((c) => c.nombre)}
      />
    </Suspense>
  );
}
