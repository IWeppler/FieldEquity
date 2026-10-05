import type { ComponentProps, ReactNode } from "react";

import { Input as ShadcnInput } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Envuelve el Input de shadcn sin modificarlo.
 *
 * El original de base-sera es solo una línea inferior, sin padding y de 40px.
 * Eso es elegante en un formulario de escritorio y malo en un potrero: no se ve
 * dónde tocar y el target queda chico. Acá pasa a caja completa con borde,
 * radio del sistema y 48px de alto en mobile.
 */

export type InputProps = ComponentProps<typeof ShadcnInput>;

export function Input({ className, ...props }: InputProps) {
  return (
    <ShadcnInput
      {...props}
      className={cn(
        "border-control-border bg-background rounded-md border px-3",
        "h-[var(--control-touch)] text-[16px] md:h-[var(--control-md)] md:text-body-sm",
        "focus-visible:border-accent-text",
        className,
      )}
    />
  );
}

export type FieldProps = {
  label: string;
  htmlFor: string;
  /** Ayuda breve. Si no aporta nada, no la pongas. */
  hint?: string;
  /** Mensaje de error. Reemplaza al hint cuando está presente. */
  error?: string;
  children: ReactNode;
  className?: string;
};

/**
 * Label + control + ayuda. El label va arriba y siempre visible: un placeholder
 * que hace de label desaparece justo cuando el usuario empieza a escribir, que
 * es cuando más lo necesita.
 */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label
        htmlFor={htmlFor}
        className="text-body-sm text-text-secondary font-medium"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-caption text-danger-foreground">{error}</p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-caption text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
