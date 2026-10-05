"use client";

import { RiLogoutBoxRLine } from "@remixicon/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cerrarSesion } from "@/app/login/acciones";
import { AREAS, SECCIONES, isActive, type NavArea } from "./nav-config";
import { useSidebarCollapse } from "./sidebar-collapse";
import { EXPLOTACION } from "@/lib/dominio";
import { cn } from "@/lib/utils";

/**
 * Sidebar de desktop: un panel sobre --surface contra el contenido sobre
 * --background.
 *
 * Desktop es la superficie de CARGA del Administrador. Las áreas están
 * siempre a la vista, sin menús que haya que descubrir, agrupadas por uso:
 * lo del día a día arriba, patrimonio y cierre en el medio, y lo del sistema
 * (importar, ajustes) abajo de todo, junto a salir. Filas de una línea: la
 * descripción de cada área hacía scrollear el sidebar.
 *
 * Plegado (desde el botón del navbar) quedan solo los iconos: se pierde la
 * explicación, no la navegación. Las áreas siguen todas visibles y en el mismo
 * orden, así que la posición aprendida sigue valiendo.
 *
 * Solo áreas, sin sus secciones: las secciones ya están en las pestañas de
 * arriba del contenido y en el breadcrumb. Repetirlas acá alargaba la lista
 * hasta hacerla scrollear y movía de lugar las áreas de abajo según dónde
 * estuvieras parado.
 */
export type UsuarioSidebar = { nombre: string };

export function SidebarNav() {
  const pathname = usePathname();
  const { collapsed } = useSidebarCollapse();

  return (
    <aside
      className={cn(
        "bg-sidebar border-border hidden h-dvh shrink-0 flex-col border-r transition-[width] duration-[var(--duration-normal)] ease-in-out motion-reduce:transition-none lg:flex",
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
            title={`${EXPLOTACION.nombre}`}
          >
            LML
          </span>
        ) : (
          <div className="min-w-0">
            <p className="text-body-sm text-text-primary truncate">
              {EXPLOTACION.nombre}
            </p>
          </div>
        )}
      </div>

      {/* min-h-0 + overflow-y-auto: en una pantalla baja scrollea la lista y
          no el sidebar entero. La barra es fina y del color del borde para que
          no compita con los iconos; overscroll-contain evita que al llegar al
          final se arrastre el contenido de al lado. */}
      <nav
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-3 py-3 [scrollbar-color:var(--border-strong)_transparent] [scrollbar-width:thin]"
        aria-label="Principal"
      >
        {SECCIONES.map((sec, i) => {
          const areas = AREAS.filter((a) => a.seccion === sec.id);
          if (areas.length === 0) return null;
          return (
            <div
              key={sec.id}
              role="group"
              aria-label={sec.label}
              className={cn(
                "flex flex-col gap-0.5",
                // Sistema va pegado abajo: se usa poco y no tiene que
                // competir con lo del día a día.
                sec.id === "sistema" ? "mt-auto pt-3" : i > 0 && "pt-4",
              )}
            >
              {collapsed ? (
                i > 0 && <hr className="border-border mx-2 mb-2" aria-hidden />
              ) : (
                <p className="text-label text-text-muted px-3 pb-1.5 uppercase">
                  {sec.label}
                </p>
              )}
              {areas.map((area) => (
                <ItemArea
                  key={area.href}
                  area={area}
                  activa={isActive(pathname, area.href)}
                  plegado={collapsed}
                />
              ))}
            </div>
          );
        })}
      </nav>

      {/* Abajo de todo, fijo: cómo salir. Quién está adentro lo dice el
          navbar, a la derecha. */}
      <div
        className={cn(
          "border-border shrink-0 border-t",
          collapsed
            ? "flex justify-center p-2"
            : "flex flex-col gap-3 px-5 py-2",
        )}
      >
        {/* Server Action: la sesión de Supabase vive en cookies httpOnly, así
            que cerrarla es del lado del servidor y no desde el navegador. */}
        <button
          type="button"
          onClick={() => cerrarSesion()}
          title={collapsed ? "Cerrar sesión" : undefined}
          className={cn(
            "text-text-secondary hover:bg-background hover:text-text-primary flex items-center rounded-md press cursor-pointer",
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

function ItemArea({
  area,
  activa,
  plegado,
}: {
  area: NavArea;
  activa: boolean;
  plegado: boolean;
}) {
  const Icon = area.icon;
  return (
    <Link
      href={area.href}
      aria-current={activa ? "page" : undefined}
      title={plegado ? area.label : undefined}
      className={cn(
        "relative flex items-center rounded-md transition-colors",
        plegado ? "justify-center p-2.5" : "h-9 gap-3 px-3",
        activa
          ? "bg-background text-text-primary shadow-elev-1 font-semibold"
          : "text-text-secondary hover:bg-background/60 hover:text-text-primary",
      )}
    >
      {/* La marca de la izquierda dice dónde estás sin depender solo del
          fondo, que en algunos monitores casi no se distingue. */}
      {activa && !plegado && (
        <span
          className="bg-accent-text absolute top-2 bottom-2 left-0 w-[3px] rounded-full"
          aria-hidden
        />
      )}
      <Icon
        size={18}
        className={cn("shrink-0", activa ? "text-accent-text" : "text-text-muted")}
        aria-hidden
      />
      {plegado ? (
        <span className="sr-only">{area.label}</span>
      ) : (
        <span className="text-body-sm truncate">{area.label}</span>
      )}
    </Link>
  );
}
