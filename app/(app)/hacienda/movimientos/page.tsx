import { Suspense } from "react";

import { MovimientosTabla } from "@/components/tablas/movimientos-tabla";
import { CATEGORIAS, MOVIMIENTOS, POTREROS } from "@/lib/fixtures";

/**
 * La tabla vive en el cliente porque acá se carga: la fila nueva tiene que
 * aparecer, buscarse y ordenarse sin ir al servidor, que todavía no tiene dónde
 * guardarla. El orden y los filtros siguen viajando en la URL.
 */
export default function MovimientosPage() {
  return (
    <Suspense
      fallback={
        <div className="border-border h-64 w-full animate-pulse rounded-lg border" />
      }
    >
      <MovimientosTabla
        inicial={MOVIMIENTOS}
        categorias={CATEGORIAS}
        potreros={POTREROS.map((p) => p.nombre)}
      />
    </Suspense>
  );
}
