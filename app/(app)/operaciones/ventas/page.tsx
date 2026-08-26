import { Suspense } from "react";

import { VentasTabla } from "@/components/tablas/ventas-tabla";
import { CATEGORIAS, VENTAS } from "@/lib/fixtures";

export default function VentasPage() {
  return (
    <Suspense
      fallback={
        <div className="border-border h-64 w-full animate-pulse rounded-lg border" />
      }
    >
      <VentasTabla inicial={VENTAS} categorias={CATEGORIAS} />
    </Suspense>
  );
}
