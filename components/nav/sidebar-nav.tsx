"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AREAS, isActive } from "./nav-config";
import { ESTABLECIMIENTO } from "@/lib/fixtures";
import { cn } from "@/lib/utils";

/**
 * Sidebar de desktop: un panel sobre --surface contra el contenido sobre
 * --background.
 *
 * Desktop es la superficie de CARGA del Administrador. Las cuatro áreas están
 * siempre a la vista, sin menús que haya que descubrir, y cada una lleva
 * escrito para qué sirve en lenguaje del campo.
 */
export function SidebarNav() {
  const pathname = usePathname();

  return (
    <aside className="bg-surface border-border hidden h-dvh w-[264px] shrink-0 flex-col border-r lg:flex">
      <div className="border-border border-b px-5 py-6">
        <p className="text-label text-text-muted uppercase">FieldEquity</p>
        <p className="text-h2 text-text-primary mt-2">
          {ESTABLECIMIENTO.nombre}
        </p>
        <p className="text-body-sm text-text-muted mt-0.5">
          {ESTABLECIMIENTO.ubicacion}
        </p>
      </div>

      {/* min-h-0 + overflow-y-auto: si algún día hay más áreas que alto de
          pantalla, scrollea la lista y no el sidebar entero. */}
      <nav
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3"
        aria-label="Principal"
      >
        {AREAS.map((area) => {
          const active = isActive(pathname, area.href);
          const Icon = area.icon;
          return (
            <div key={area.href}>
              <Link
                href={area.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-start gap-3 rounded-md px-3 py-2.5 transition-colors",
                  active
                    ? "bg-background text-text-primary shadow-elev-1"
                    : "text-text-secondary hover:bg-background/60",
                )}
              >
                <Icon
                  size={20}
                  className={cn(
                    "mt-0.5 shrink-0",
                    active ? "text-accent-text" : "text-text-muted",
                  )}
                  aria-hidden
                />
                <span className="flex min-w-0 flex-col">
                  <span className="text-body font-medium">{area.label}</span>
                  <span className="text-caption text-text-muted">
                    {area.question}
                  </span>
                </span>
              </Link>

              {active && area.sub && (
                <ul className="border-border mt-1 mb-1 ml-[26px] flex flex-col border-l pl-3">
                  {area.sub.map((item) => {
                    const subActive = isActive(pathname, item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={subActive ? "page" : undefined}
                          className={cn(
                            "text-body-sm block rounded-sm px-2 py-1.5 transition-colors",
                            subActive
                              ? "text-accent-text font-semibold"
                              : "text-text-secondary hover:text-text-primary",
                          )}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-border border-t px-5 py-4">
        <p className="text-label text-text-muted uppercase">Sesión</p>
        <p className="text-body-sm text-text-primary mt-1">Administrador</p>
      </div>
    </aside>
  );
}
