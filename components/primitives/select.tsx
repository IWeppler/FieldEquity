"use client";

import {
  Select as ShadcnSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

/**
 * Envuelve el Select de shadcn (base-sera, sobre @base-ui/react) sin
 * modificarlo, igual que Button e Input.
 *
 * Qué se pisa y por qué: el original es una línea inferior sin caja ni radio.
 * Un filtro que no parece un control no se toca; acá pasa a caja completa con
 * borde y radio 8px, a la misma altura que el buscador que tiene al lado.
 *
 * Recibe las opciones como datos, no como children: quien lo usa arma un array
 * y no tiene que conocer las cinco partes del primitivo.
 */

export type SelectOption = { value: string; label: string };

export type SelectProps = {
  value: string;
  onValueChange: (value: string) => void;
  opciones: SelectOption[];
  /** Texto del trigger cuando no hay nada elegido. */
  placeholder: string;
  id?: string;
  "aria-label"?: string;
  className?: string;
};

export function Select({
  value,
  onValueChange,
  opciones,
  placeholder,
  id,
  className,
  ...props
}: SelectProps) {
  return (
    <ShadcnSelect
      items={opciones}
      value={value}
      // Base UI manda `null` cuando se deselecciona; la URL habla en strings.
      onValueChange={(v) => onValueChange((v as string | null) ?? "")}
    >
      <SelectTrigger
        id={id}
        aria-label={props["aria-label"]}
        className={cn(
          "border-border bg-background text-body-sm h-9 gap-2 rounded-md border px-2.5",
          "focus-visible:border-accent-text",
          value ? "text-text-primary" : "text-text-muted",
          className,
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        align="start"
        // false: el popup cuelga del trigger como un dropdown, en vez de
        // taparlo alineando el ítem elegido como hace el select nativo de iOS.
        alignItemWithTrigger={false}
        className="border-border text-body-sm rounded-md border"
      >
        {opciones.map((o) => (
          <SelectItem key={o.value} value={o.value} className="rounded-md">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </ShadcnSelect>
  );
}
