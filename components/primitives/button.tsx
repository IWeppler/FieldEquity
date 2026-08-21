import type { ComponentProps } from "react";

import { Button as ShadcnButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ShadcnButtonProps = ComponentProps<typeof ShadcnButton>;

/**
 * Envuelve el Button de shadcn (estilo base-sera, sobre @base-ui/react) sin
 * modificarlo, así el CLI puede seguir actualizando components/ui/button.tsx.
 *
 * Qué se pisa y por qué: el original es `uppercase` a 12px con tracking ancho y
 * radio 0. Doce píxeles en mayúsculas es lo más difícil de leer que hay, y
 * quien más aprieta botones acá es el Administrador, que tiene poca
 * familiaridad con software. Pasa a sentence case a 15px con radio 8px.
 *
 * Las mayúsculas se quedan donde sí son idioma del sistema: los encabezados
 * de columna y los labels de campo.
 *
 * Los overrides los resuelve twMerge (vía `cn`): `normal-case` gana sobre
 * `uppercase`, `rounded-md` sobre `rounded-none`, `text-[15px]` sobre
 * `text-xs`, `tracking-normal` sobre `tracking-widest`.
 */

const SIZES = {
  /** 44px — el mínimo cómodo en desktop. */
  default: "h-11 px-5",
  /** 56px — el botón primario de una pantalla de carga. Imposible de no ver. */
  field: "h-10 px-4 text-[14px]",
  /** 40px — acciones secundarias dentro de una fila densa. */
  sm: "h-10 px-4 text-[14px]",
  /** Cuadrado de 44px. */
  icon: "size-11 px-0",
  /** Cuadrado de 56px. */
  "icon-field": "size-14 px-0",
} as const;

export type ButtonProps = Omit<ShadcnButtonProps, "size"> & {
  size?: keyof typeof SIZES;
};

export function Button({
  size = "default",
  className,
  ...props
}: ButtonProps) {
  return (
    <ShadcnButton
      {...props}
      className={cn(
        "rounded-md text-[15px] font-semibold tracking-normal normal-case cursor-pointer",
        SIZES[size],
        className,
      )}
    />
  );
}
