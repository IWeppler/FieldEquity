"use client";

import { RiCloseLine, RiLogoutBoxRLine, RiMenuLine } from "@remixicon/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { cerrarSesion } from "@/app/login/acciones";
import { SwitchMoneda } from "@/components/moneda/switch-moneda";
import { AREAS, SECCIONES, areaForPath, isActive, subActivaDe } from "./nav-config";
import type { UsuarioSidebar } from "./sidebar-nav";
import type { Notificacion } from "@/lib/datos/notificaciones";
import { Campana } from "./campana";
import { SelectorEjercicio } from "./selector-ejercicio";
import { EXPLOTACION } from "@/lib/dominio";
import { cn } from "@/lib/utils";

/**
 * Navegación de mobile: lectura y nada más.
 *
 * El celular es la superficie del Inversor, que mira resultados; la carga vive
 * en desktop.
 *
 * Antes había una fila de tabs con scroll horizontal. Con cinco áreas —- y
 * "Operaciones" y "Configuración" adentro —- las últimas quedaban fuera de
 * pantalla: navegación que hay que descubrir arrastrando. Ahora la barra
 * muestra solo dónde estás y el menú se abre a pantalla completa, donde entran
 * las cinco áreas con sus subsecciones sin competir por ancho.
 *
 * A pantalla completa y no un panel corto: en un teléfono, media pantalla de
 * menú sobre media de contenido deja dudando qué se toca. Y 100dvh —- no vh —-
 * porque la barra del navegador móvil se pliega al scrollear y con vh el pie
 * del menú queda debajo de ella.
 *
 * Nada baja de 13px. La restricción del celular es el ancho, no la capacidad
 * de quien lee.
 */
export function MobileTopbar({
  usuario,
  notificaciones,
  ejercicio,
}: {
  usuario: UsuarioSidebar;
  notificaciones: Notificacion[];
  ejercicio: Parameters<typeof SelectorEjercicio>[0];
}) {
  const pathname = usePathname();
  const area = areaForPath(pathname);
  const [abierto, setAbierto] = useState(false);

  // Con el menú abierto no scrollea lo de atrás. Sin esto, el dedo mueve el
  // contenido de abajo y al cerrar quedás en otro lugar del que dejaste.
  useEffect(() => {
    if (!abierto) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, [abierto]);

  // Escape cierra: es gratis y quien usa el teléfono con teclado lo espera.
  useEffect(() => {
    if (!abierto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [abierto]);

  return (
    <>
      <header className="bg-surface border-border sticky top-0 z-30 border-b lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-col">
            <span className="text-h3 text-text-primary truncate">
              {area?.label ?? EXPLOTACION.nombre}
            </span>
            <span className="text-text-muted truncate text-[13px]">
              {EXPLOTACION.nombre}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <SelectorEjercicio {...ejercicio} />
            <SwitchMoneda />
            <Campana notificaciones={notificaciones} />
            <button
              type="button"
              onClick={() => setAbierto(true)}
              aria-label="Abrir el menú"
              aria-expanded={abierto}
              className="text-text-secondary hover:bg-background hover:text-text-primary focus-visible:outline-accent-text flex size-10 items-center justify-center rounded-md press focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <RiMenuLine size={22} aria-hidden />
            </button>
          </div>
        </div>
      </header>

      {abierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú"
          data-slot="mobile-menu"
          className="bg-background animate-in fade-in-0 slide-in-from-top-2 ease-out fixed inset-0 z-50 flex h-[100dvh] flex-col duration-200 lg:hidden"
        >
          <div className="border-border flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3">
            <div className="min-w-0">
              <p className="text-label text-text-muted uppercase">
                FieldEquity
              </p>
              <p className="text-body-sm text-text-primary truncate">
                {EXPLOTACION.nombre}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              aria-label="Cerrar el menú"
              className="text-text-secondary hover:bg-surface hover:text-text-primary focus-visible:outline-accent-text flex size-10 items-center justify-center rounded-md press focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <RiCloseLine size={22} aria-hidden />
            </button>
          </div>

          {/* La lista es lo único que scrollea: el pie con la sesión queda
              pegado abajo aunque haya más áreas que alto de pantalla. */}
          <nav
            aria-label="Principal"
            className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3"
          >
            {AREAS.map((a, i) => {
              const active = isActive(pathname, a.href);
              const Icon = a.icon;
              const nuevaSeccion = i === 0 || AREAS[i - 1].seccion !== a.seccion;
              return (
                <div key={a.href}>
                  {nuevaSeccion && (
                    <p
                      className={cn(
                        "text-label text-text-muted px-3 pb-1 uppercase",
                        i > 0 && "pt-4",
                      )}
                    >
                      {SECCIONES.find((x) => x.id === a.seccion)?.label}
                    </p>
                  )}
                  <Link
                    href={a.href}
                    onClick={() => setAbierto(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-3 transition-colors",
                      active
                        ? "bg-surface text-text-primary"
                        : "text-text-secondary",
                    )}
                  >
                    <Icon
                      size={20}
                      className={cn(
                        "shrink-0",
                        active ? "text-accent-text" : "text-text-muted",
                      )}
                      aria-hidden
                    />
                    <span className="text-body font-medium">{a.label}</span>
                  </Link>

                  {/* Las subsecciones se despliegan solo en el área donde
                      estás: en mobile, cinco áreas abiertas de una serían una
                      lista de dieciséis links. */}
                  {active && a.sub && (
                    <ul className="border-border mt-1 mb-1 ml-[26px] flex flex-col border-l pl-3">
                      {a.sub.map((item) => {
                        const subActive = subActivaDe(pathname, a.sub ?? []) === item.href;
                        return (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              onClick={() => setAbierto(false)}
                              aria-current={subActive ? "page" : undefined}
                              className={cn(
                                "text-body-sm block rounded-sm px-2 py-2.5 transition-colors",
                                subActive
                                  ? "text-accent-text font-semibold"
                                  : "text-text-secondary",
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

          <div className="border-border flex shrink-0 items-center justify-between gap-3 border-t px-4 py-4">
            <p className="text-body-sm text-text-primary min-w-0 truncate font-medium">
              {usuario.nombre}
            </p>

            {/* Server Action: la sesión de Supabase vive en cookies httpOnly,
                así que cerrarla es del lado del servidor. */}
            <button
              type="button"
              onClick={() => cerrarSesion()}
              className="text-text-secondary hover:bg-surface hover:text-text-primary text-body-sm flex h-10 shrink-0 items-center gap-2 rounded-md px-3 press"
            >
              <RiLogoutBoxRLine size={18} aria-hidden />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </>
  );
}
