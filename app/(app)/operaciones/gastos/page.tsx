import { Suspense } from "react";

import { GastosTabla } from "@/components/tablas/gastos-tabla";
import { GASTOS } from "@/lib/fixtures";

export default function GastosPage() {
  return (
    <Suspense
      fallback={
        <div className="border-border h-64 w-full animate-pulse rounded-lg border" />
      }
    >
      <GastosTabla inicial={GASTOS} />
    </Suspense>
  );
}
