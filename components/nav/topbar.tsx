"use client";

import { RiSidebarFoldLine, RiSidebarUnfoldLine } from "@remixicon/react";
import { usePathname } from "next/navigation";

import { SwitchMoneda } from "@/components/moneda/switch-moneda";
import { areaForPath } from "./nav-config";
import { useSidebarCollapse } from "./sidebar-collapse";
import { EXPLOTACION } from "@/lib/dominio";
import { formatDate, formatHead } from "@/lib/format";
import type { TipoCambioVigente } from "@/lib/tipo-cambio";

/**
 * Navbar de desktop: dice dónde estás y deja plegar el sidebar.
 *
 * Es sticky porque la columna de contenido es la única que scrollea: bajando
 * por una tabla larga se sigue viendo de qué área es la tabla, y el botón de
 * plegado queda a mano justo cuando el ancho hace falta.
 *
 * En mobile no existe: ahí no hay sidebar que plegar y el título ya lo pone
 * `MobileTopbar`.
 */
export function Topbar({
  tipoCambio,
  campos,
  hectareas,
}: {
  tipoCambio: TipoCambioVigente | null;
  /** Cuántos campos hay cargados. Antes salía de un fixture. */
  campos: number;
  /** Hectáreas propias, de la base. */
  hectareas: number;
}) {
  const pathname = usePathname();
  const area = areaForPath(pathname);
  const { collapsed, toggle } = useSidebarCollapse();

  const Icon = collapsed ? RiSidebarUnfoldLine : RiSidebarFoldLine;
  const label = collapsed ? "Expandir el menú" : "Plegar el menú";

  return (
    <header className="bg-background/85 border-border sticky top-0 z-20 hidden h-14 shrink-0 items-center gap-3 border-b px-4 backdrop-blur lg:flex">
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-expanded={!collapsed}
        title={label}
        className="text-text-muted hover:bg-surface hover:text-text-primary focus-visible:outline-accent-text -ml-1 flex size-9 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <Icon size={20} aria-hidden />
      </button>

      {area && (
        <div className="flex min-w-0 items-baseline gap-2">
          <h1 className="text-h3 text-text-primary shrink-0">{area.label}</h1>
          <span className="text-text-muted shrink-0" aria-hidden>
            ·
          </span>
          <p className="text-body-sm text-text-secondary truncate">
            {area.question}
          </p>
        </div>
      )}

      {/* Contexto del establecimiento: no cambia con la ruta, así que vive en
          el marco y no en el dashboard. El tipo de cambio va acá porque toda
          cifra en dólares de cualquier pantalla se convirtió con ese número:
          si está viejo, conviene verlo antes de leer los importes. */}
      <p className="text-caption text-text-muted ml-auto hidden shrink-0 truncate xl:block">
        {EXPLOTACION.nombre} · {campos} campos · {formatHead(hectareas)} ha ·{" "}
        {tipoCambio ? (
          <>
            <span data-numeric>{tipoCambio.valor.toLocaleString("es-AR")}</span>{" "}
            ARS/USD {tipoCambio.fuente} al {formatDate(tipoCambio.fecha)}
            {/* Tres días es fin de semana largo; más que eso, el dato quedó
                viejo y conviene saberlo ANTES de leer los importes. */}
            {tipoCambio.antiguedadEnDias > 3 && (
              <span className="text-danger-foreground">
                {" "}
                · hace {tipoCambio.antiguedadEnDias} días
              </span>
            )}
          </>
        ) : (
          <span className="text-danger-foreground">Sin cotización cargada</span>
        )}
      </p>

      {/* La moneda vive en el marco, no en cada pantalla: cambia TODA la app de
          una vez y se ve en qué está parado sin bajar a mirar una cifra. */}
      <SwitchMoneda className="ml-auto xl:ml-3" />
    </header>
  );
}
