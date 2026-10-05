"use client";

import Link from "next/link";
import {
  RiArrowRightSLine,
  RiSidebarFoldLine,
  RiSidebarUnfoldLine,
} from "@remixicon/react";
import { usePathname } from "next/navigation";

import { SwitchMoneda } from "@/components/moneda/switch-moneda";
import type { Notificacion } from "@/lib/datos/notificaciones";
import { Campana } from "./campana";
import { SelectorEjercicio } from "./selector-ejercicio";
import { migasDe } from "./nav-config";
import { useSidebarCollapse } from "./sidebar-collapse";
import { formatDate } from "@/lib/format";
import type { TipoCambioVigente } from "@/lib/tipo-cambio";

/**
 * Navbar de desktop: dónde estás, con qué dólar se convierte y quién está
 * adentro.
 *
 * Es sticky porque la columna de contenido es la única que scrollea: bajando
 * por una tabla larga se sigue viendo en qué pantalla estás, y el botón de
 * plegado queda a mano justo cuando el ancho hace falta.
 *
 * En mobile no existe: ahí no hay sidebar que plegar y el título ya lo pone
 * `MobileTopbar`.
 */
export function Topbar({
  tipoCambio,
  usuario,
  notificaciones,
  ejercicio,
}: {
  tipoCambio: TipoCambioVigente | null;
  usuario: { nombre: string };
  notificaciones: Notificacion[];
  ejercicio: Parameters<typeof SelectorEjercicio>[0];
}) {
  const pathname = usePathname();
  const migas = migasDe(pathname);
  const { collapsed, toggle } = useSidebarCollapse();

  const Icon = collapsed ? RiSidebarUnfoldLine : RiSidebarFoldLine;
  const label = collapsed ? "Expandir el menú" : "Plegar el menú";

  return (
    <header className="bg-background/95 border-border sticky top-0 z-20 hidden h-14 shrink-0 items-center gap-3 border-b px-[var(--page-gutter)] backdrop-blur lg:flex">
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-expanded={!collapsed}
        title={label}
        className="text-text-muted hover:bg-surface hover:text-text-primary focus-visible:outline-accent-text -ml-1 flex size-9 shrink-0 items-center justify-center rounded-md press focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <Icon size={20} aria-hidden />
      </button>

      {/* Breadcrumb: cada tramo menos el último lleva de vuelta un nivel. */}
      {migas.length > 0 && (
        <nav aria-label="Ruta" className="min-w-0">
          <ol className="text-body-sm flex min-w-0 items-center gap-1">
            {migas.map((m, i) => {
              const ultima = i === migas.length - 1;
              return (
                <li key={m.href} className="flex min-w-0 items-center gap-1">
                  {i > 0 && (
                    <RiArrowRightSLine
                      size={16}
                      className="text-text-muted shrink-0"
                      aria-hidden
                    />
                  )}
                  {ultima ? (
                    <span
                      aria-current="page"
                      className="text-text-primary truncate font-semibold"
                    >
                      {m.label}
                    </span>
                  ) : (
                    <Link
                      href={m.href}
                      className="text-text-secondary hover:text-text-primary truncate"
                    >
                      {m.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {/* Los dos controles que cambian cómo se leen todos los números: qué
          período y en qué moneda. La cotización con la que se convierte queda
          en el título del switch, y si está vieja se avisa con un punto. */}
      <SelectorEjercicio {...ejercicio} className="ml-auto" />

      {/* La moneda vive en el marco, no en cada pantalla: cambia TODA la app de
          una vez y se ve en qué está parado sin bajar a mirar una cifra. */}
      <span
        className="relative"
        title={
          tipoCambio
            ? `Dólar ${tipoCambio.fuente} ${tipoCambio.valor.toLocaleString("es-AR")} al ${formatDate(tipoCambio.fecha)}${tipoCambio.antiguedadEnDias > 3 ? ` · hace ${tipoCambio.antiguedadEnDias} días` : ""}`
            : "Sin cotización cargada"
        }
      >
        <SwitchMoneda />
        {(!tipoCambio || tipoCambio.antiguedadEnDias > 3) && (
          <span
            className="bg-danger-foreground absolute -top-0.5 -right-0.5 size-2 rounded-full"
            aria-label="La cotización del dólar está desactualizada"
          />
        )}
      </span>

      <Campana notificaciones={notificaciones} />

      <span
        className="border-border text-body-sm text-text-primary max-w-48 shrink-0 truncate border-l pl-3 font-medium"
        title={usuario.nombre}
      >
        {usuario.nombre}
      </span>
    </header>
  );
}
