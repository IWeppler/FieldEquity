import type { ReactNode } from "react";
import type { RemixiconComponentType } from "@remixicon/react";

import { cn } from "@/lib/utils";

export type EmptyStateProps = {
  /** Ícono de remixicon. */
  icon?: RemixiconComponentType;
  /** Qué falta, en positivo: "Cargá la primera venta del ejercicio". */
  title: string;
  /** Una línea de contexto. Opcional — si no aporta, no la pongas. */
  hint?: string;
  /** El botón que resuelve el vacío. */
  action?: ReactNode;
  className?: string;
};

/**
 * Una invitación a cargar algo, no una disculpa.
 *
 * Nunca "No hay datos" ni "Nada para mostrar": eso le dice al Administrador que
 * el sistema está vacío, no qué puede hacer al respecto. El título es siempre
 * un verbo en imperativo y el botón hace exactamente eso.
 */
export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "border-border bg-surface/50 flex flex-col items-center rounded-lg border border-dashed px-6 py-12 text-center",
        className,
      )}
    >
      {Icon && (
        <Icon size={28} className="text-accent-text mb-4" aria-hidden />
      )}
      <p className="text-h3 text-text-primary max-w-[36ch]">{title}</p>
      {hint && (
        <p className="text-body-sm text-text-secondary mt-2 max-w-[46ch]">
          {hint}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
