"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { AREAS, areaForPath, isActive } from "./nav-config";
import { ESTABLECIMIENTO } from "@/lib/fixtures";
import { cn } from "@/lib/utils";

/**
 * Navegación de mobile: lectura y nada más.
 *
 * El celular es la superficie del Inversor, que mira resultados; la carga vive
 * en desktop. Por eso no hay barra inferior de acción ni botón de carga: solo
 * una fila para moverse entre las cuatro áreas y entrar a un número.
 *
 * Nada baja de 13px. La restricción del celular es el ancho, no la capacidad
 * de quien lee.
 */
export function MobileTopbar() {
  const pathname = usePathname();
  const area = areaForPath(pathname);

  return (
    <header className="bg-surface border-border sticky top-0 z-30 border-b lg:hidden">
      <div className="flex items-baseline justify-between gap-3 px-4 pt-3 pb-2">
        <span className="text-h3 text-text-primary truncate">
          {area?.label ?? ESTABLECIMIENTO.nombre}
        </span>
        <span className="text-[13px] text-text-muted truncate">
          {ESTABLECIMIENTO.nombre}
        </span>
      </div>

      <nav aria-label="Principal" className="overflow-x-auto px-4">
        <ul className="flex min-w-max gap-1 pb-1">
          {AREAS.map((a) => {
            const active = isActive(pathname, a.href);
            return (
              <li key={a.href}>
                <Link
                  href={a.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-9 items-center rounded-sm px-3 text-[13px] transition-colors",
                    active
                      ? "bg-background text-text-primary font-semibold"
                      : "text-text-secondary",
                  )}
                >
                  {a.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
