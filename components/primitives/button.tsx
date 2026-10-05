import type { ComponentProps } from "react";

import { Button as ShadcnButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ShadcnButtonProps = ComponentProps<typeof ShadcnButton>;

/** Acciones sobre Base UI: tamaños comunes, frase normal y respuesta al clic.
 * Los valores de altura se definen en app/tokens.css.
 */

const SIZES = {
  /** 40 px en escritorio, 48 px en móvil. */
  default: "h-[var(--control-touch)] px-5 md:h-[var(--control-md)]",
  /** Acción principal de formulario: 40/48 px. */
  field: "h-[var(--control-touch)] px-4 text-body-sm md:h-[var(--control-md)]",
  /** 32 px: acciones compactas en escritorio. */
  sm: "h-[var(--control-sm)] px-3 text-body-sm",
  /** Control de icono: 40/48 px. */
  icon: "size-[var(--control-touch)] px-0 md:size-[var(--control-md)]",
  /** Control de icono amplio: 48 px. */
  "icon-field": "size-[var(--control-lg)] px-0",
} as const;

export type ButtonProps = Omit<ShadcnButtonProps, "size"> & {
  size?: keyof typeof SIZES;
};

export function Button({ size = "default", className, ...props }: ButtonProps) {
  return (
    <ShadcnButton
      {...props}
      size={size === "sm" ? "sm" : size.startsWith("icon") ? "icon" : "default"}
      className={cn(
        "rounded-md text-body-sm font-medium tracking-normal normal-case cursor-pointer",
        "transition-[color,background-color,border-color,box-shadow,opacity,scale] duration-[var(--duration-fast)] ease-out motion-reduce:transition-none motion-reduce:active:scale-100",
        "active:not-aria-[haspopup]:translate-y-0 active:not-disabled:scale-[0.97]",
        SIZES[size],
        className,
      )}
    />
  );
}
