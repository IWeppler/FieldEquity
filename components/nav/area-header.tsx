import type { ReactNode } from "react";

import { SubNav } from "./sub-nav";
import { AREAS } from "./nav-config";

/**
 * Encabezado de área: título grande (oculto en mobile, donde ya lo dice la
 * barra superior) y la fila de tabs de sub-área si el área tiene.
 */
export function AreaHeader({
  href,
  action,
}: {
  href: string;
  action?: ReactNode;
}) {
  const area = AREAS.find((a) => a.href === href);
  if (!area) return null;

  return (
    <div className="mb-6 flex flex-col gap-4">
      <div className="hidden items-start justify-between gap-4 lg:flex">
        <div>
          <h1 className="text-display text-text-primary">{area.label}</h1>
          <p className="text-body text-text-secondary mt-1">{area.question}</p>
        </div>
        {action}
      </div>

      {action && <div className="lg:hidden">{action}</div>}

      {area.sub && <SubNav items={area.sub} />}
    </div>
  );
}
