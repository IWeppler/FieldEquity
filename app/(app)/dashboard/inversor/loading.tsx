import { cn } from "@/lib/utils";

/**
 * Propio y no el de /dashboard: el loading de la carpeta de arriba también
 * envolvería esta página, y mostraría la cinta y las cuatro cards de otra
 * pantalla mientras carga una que tiene un hero y tres métricas.
 */
export default function CargandoInversor() {
  return (
    <div
      className="mx-auto flex w-full max-w-[1480px] flex-col gap-5 pb-10"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Cargando el panel del inversor…</span>

      <div>
        <Barra className="h-2.5 w-28" />
        <Barra className="mt-3 h-6 w-72" />
      </div>

      <div className="bg-accent-deep rounded-lg px-6 py-7 sm:px-8 sm:py-8">
        <Barra className="bg-on-dark-fill h-2.5 w-44" />
        <Barra className="bg-on-dark-fill mt-4 h-8 w-56" />
        <Barra className="bg-on-dark-fill mt-4 h-3 w-full max-w-xl" />
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="border-border min-h-44 rounded-lg border p-5">
            <Barra className="h-2.5 w-32" />
            <Barra className="mt-4 h-6 w-36" />
            <Barra className="mt-3 h-3 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Barra({ className }: { className?: string }) {
  return (
    <div
      className={cn("bg-surface motion-safe:animate-pulse rounded-xs", className)}
    />
  );
}
