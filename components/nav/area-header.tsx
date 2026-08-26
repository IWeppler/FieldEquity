"use client";

import { usePathname } from "next/navigation";

import { SubNav } from "./sub-nav";
import { areaForPath } from "./nav-config";

/**
 * Tabs de sub-área arriba del contenido, para las áreas que tienen.
 *
 * El título y la descripción del área ya los pone el navbar, así que acá queda
 * solo la fila de secciones; las áreas sin sub-áreas no dibujan nada.
 */
export function AreaHeader() {
  const pathname = usePathname();
  const area = areaForPath(pathname);
  if (!area?.sub) return null;

  return (
    <div className="mb-6">
      <SubNav items={area.sub} />
    </div>
  );
}
