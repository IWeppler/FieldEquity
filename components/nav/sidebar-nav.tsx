"use client";

import { RiLogoutBoxRLine } from "@remixicon/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cerrarSesion } from "@/app/login/acciones";
import { AREAS, isActive } from "./nav-config";
import { useSidebarCollapse } from "./sidebar-collapse";
import { EXPLOTACION } from "@/lib/fixtures";
import { cn } from "@/lib/utils";

/**
 * Sidebar de desktop: un panel sobre --surface contra el contenido sobre
 * --background.
 *
 * Desktop es la superficie de CARGA del Administrador. Las cuatro áreas están
 * siempre a la vista, sin menús que haya que descubrir, y cada una lleva
 * escrito para qué sirve en lenguaje del campo.
 *
 * Plegado (desde el botón del navbar) quedan solo los iconos: se pierde la
 * explicación, no la navegación. Las áreas siguen todas visibles y en el mismo
 * orden, así que la posición aprendida sigue valiendo.
 */
export type UsuarioSidebar = { nombre: string; rol: string };

export function SidebarNav({ usuario }: { usuario: UsuarioSidebar }) {
  const pathname = usePathname();
  const { collapsed } = useSidebarCollapse();

  return (
    <aside
      className={cn(
        "bg-sidebar border-border hidden h-dvh shrink-0 flex-col border-r transition-[width] duration-200 lg:flex",
        collapsed ? "w-[72px]" : "w-[264px]",
      )}
    >
      <div
        className={cn(
          "border-border flex h-14 shrink-0 items-center border-b",
          collapsed ? "justify-center px-2" : "px-5",
        )}
      >
        {collapsed ? (
          <span
            className="text-label text-text-muted uppercase"
            title={`FieldEquity · ${EXPLOTACION.nombre}`}
          >
            FE
          </span>
        ) : (
          <div className="min-w-0">
            <p className="text-label text-text-muted uppercase">FieldEquity</p>
            <p className="text-body-sm text-text-primary truncate">
              {EXPLOTACION.nombre}
            </p>
          </div>
        )}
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
                title={
                  collapsed ? `${area.label} · ${area.question}` : undefined
                }
                className={cn(
                  "flex rounded-md transition-colors",
                  collapsed
                    ? "items-center justify-center p-2.5"
                    : "items-start gap-3 px-3 py-2.5",
                  active
                    ? "bg-background text-text-primary shadow-elev-1"
                    : "text-text-secondary hover:bg-background/60",
                )}
              >
                <Icon
                  size={20}
                  className={cn(
                    "shrink-0",
                    !collapsed && "mt-0.5",
                    active ? "text-accent-text" : "text-text-muted",
                  )}
                  aria-hidden
                />
                {collapsed ? (
                  <span className="sr-only">{area.label}</span>
                ) : (
                  <span className="flex min-w-0 flex-col">
                    <span className="text-body font-medium">{area.label}</span>
                    <span className="text-caption text-text-muted">
                      {area.question}
                    </span>
                  </span>
                )}
              </Link>

              {!collapsed && active && area.sub && (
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

      {/* Abajo de todo, fijo: quién está adentro y cómo salir. Es lo último
          que se busca, así que ocupa el borde inferior y no la lista. */}
      <div
        className={cn(
          "border-border shrink-0 border-t",
          collapsed
            ? "flex justify-center p-2"
            : "flex flex-col gap-3 px-5 py-4",
        )}
      >
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-body-sm text-text-primary truncate font-medium">
              {usuario.nombre}
            </p>
            <p className="text-caption text-text-muted truncate">
              {usuario.rol}
            </p>
          </div>
        )}

        {/* Server Action: la sesión de Supabase vive en cookies httpOnly, así
            que cerrarla es del lado del servidor y no desde el navegador. */}
        <button
          type="button"
          onClick={() => cerrarSesion()}
          title={collapsed ? "Cerrar sesión" : undefined}
          className={cn(
            "text-text-secondary hover:bg-background hover:text-text-primary flex items-center rounded-md transition-colors",
            collapsed
              ? "size-9 justify-center"
              : "text-body-sm h-9 justify-start gap-2 px-2 -mx-2",
          )}
        >
          <RiLogoutBoxRLine size={18} className="shrink-0" aria-hidden />
          {collapsed ? (
            <span className="sr-only">Cerrar sesión</span>
          ) : (
            <span>Cerrar sesión</span>
          )}
        </button>
      </div>
    </aside>
  );
}
