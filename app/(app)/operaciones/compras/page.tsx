import { Suspense } from "react";

import { ComprasTabla } from "@/components/tablas/compras-tabla";
import { CATEGORIAS, COMPRAS } from "@/lib/fixtures";

export default function ComprasPage() {
  return (
    <Suspense
      fallback={
        <div className="border-border h-64 w-full animate-pulse rounded-lg border" />
      }
    >
      <ComprasTabla inicial={COMPRAS} categorias={CATEGORIAS} />
    </Suspense>
  );
}
