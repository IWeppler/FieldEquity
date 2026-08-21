import type { ComponentProps, ReactNode } from "react";

import { Input as ShadcnInput } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Envuelve el Input de shadcn sin modificarlo.
 *
 * El original de base-sera es solo una línea inferior, sin padding y de 40px.
 * Eso es elegante en un formulario de escritorio y malo en un potrero: no se ve
 * dónde tocar y el target queda chico. Acá pasa a caja completa con borde,
 * radio 8px y 56px de alto en mobile.
 */

export type InputProps = ComponentProps<typeof ShadcnInput>;

export function Input({ className, ...props }: InputProps) {
  return (
    <ShadcnInput
      {...props}
      className={cn(
        "border-border bg-background rounded-md border px-4",
        "h-14 text-[16px] md:h-11 md:text-[15px]",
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
        className="text-label text-text-secondary uppercase"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-body-sm text-danger-foreground">{error}</p>
      ) : hint ? (
        <p className="text-body-sm text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
