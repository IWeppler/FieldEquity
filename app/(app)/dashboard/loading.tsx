import { cn } from "@/lib/utils";

/**
 * Lo que se ve mientras el dashboard junta sus diez consultas.
 *
 * Es `force-dynamic` y no hay caché: sin esto, al tocar "Dashboard" en el
 * menú la pantalla anterior se quedaba quieta hasta que llegaba todo, y
 * parecía que el click no había hecho nada.
 *
 * Copia la forma de lo que viene —- la cinta oscura, las cuatro cards, los
 * dos paneles —- para que al llegar los datos nada salte de lugar. Las barras
 * laten (`animate-pulse`) solo si el sistema no pide movimiento reducido; si
 * lo pide, quedan quietas y la forma alcanza para decir "está cargando".
 */
export default function CargandoDashboard() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-live="polite">
      <span className="sr-only">Cargando el dashboard…</span>

      <div className="bg-accent-deep grid grid-cols-1 overflow-hidden rounded-lg lg:grid-cols-[1.35fr_1.15fr_1fr]">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="border-on-dark-line border-b px-5 py-4 last:border-b-0 lg:border-r lg:border-b-0 lg:last:border-r-0"
          >
            <Barra className="bg-on-dark-fill h-2.5 w-32" />
            <Barra
              className={cn("bg-on-dark-fill mt-3", i === 0 ? "h-8 w-28" : "h-6 w-36")}
            />
            <Barra className="bg-on-dark-fill mt-2.5 h-3 w-48" />
          </div>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="border-border rounded-lg border px-4 py-3 lg:px-5 lg:py-4"
          >
            <Barra className="h-2.5 w-24" />
            <Barra className="mt-2.5 h-6 w-32" />
            <Barra className="mt-2 h-3 w-40" />
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <PanelVacio alto="h-72" />
        <PanelVacio alto="h-72" />
      </div>
    </div>
  );
}

function Barra({ className = "" }: { className?: string }) {
  return (
    <div className={cn("bg-surface motion-safe:animate-pulse rounded-xs", className)} />
  );
}

function PanelVacio({ alto }: { alto: string }) {
  return (
    <div className="border-border overflow-hidden rounded-lg border">
      <div className="border-border bg-surface border-b px-4 py-3">
        <Barra className="bg-border h-2.5 w-28" />
      </div>
      <div className={cn("p-4", alto)}>
        <Barra className="h-full w-full" />
      </div>
    </div>
  );
}
