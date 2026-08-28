import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { Suspense } from "react";

import { ComprasTabla } from "@/components/tablas/compras-tabla";
import { traerCategorias } from "@/lib/datos/catalogos";
import { traerCompras } from "@/lib/datos/operaciones";

export default async function ComprasPage(
  props: PageProps<"/operaciones/compras">,
) {
  const params = await props.searchParams;
  const { elegido } = await ejercicioActual(params.ejercicio);
  const rango = rangoDe(elegido);

  const [compras, categorias] = await Promise.all([
    traerCompras(rango),
    traerCategorias(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="border-border h-64 w-full animate-pulse rounded-lg border" />
      }
    >
      <ComprasTabla
        inicial={compras}
        categorias={categorias.map((c) => c.nombre)}
      />
    </Suspense>
  );
}
