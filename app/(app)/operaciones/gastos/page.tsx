import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { Suspense } from "react";

import { GastosTabla } from "@/components/tablas/gastos-tabla";
import { traerGastos } from "@/lib/datos/operaciones";

export default async function GastosPage(
  props: PageProps<"/operaciones/gastos">,
) {
  const params = await props.searchParams;
  const { elegido } = await ejercicioActual(params.ejercicio);
  const rango = rangoDe(elegido);

  const gastos = await traerGastos(rango);

  return (
    <Suspense
      fallback={
        <div className="border-border h-64 w-full animate-pulse rounded-lg border" />
      }
    >
      <GastosTabla inicial={gastos} />
    </Suspense>
  );
}
