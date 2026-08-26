"use client";

import { useState } from "react";
import { RiCalendarLine } from "@remixicon/react";
import { es } from "react-day-picker/locale";

import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";

/**
 * Una fecha suelta, con el calendario de shadcn.
 *
 * Reemplaza al `<input type="date">`: el nativo cambia de forma en cada
 * navegador, en Android abre una rueda de tres columnas y en desktop obliga a
 * tipear el año. Acá siempre es el mismo calendario, en español, y la fecha se
 * lee escrita —- "16 ago 2026" —- en vez de 16/08/2026, que se confunde con
 * 08/16 apenas alguien mira rápido.
 *
 * Habla en ISO (`2026-08-16`) hacia afuera, que es como viaja la fecha en los
 * datos, y traduce a Date solo adentro. El mediodía en la conversión no es
 * capricho: a las 00:00 un huso al oeste de UTC devuelve el día anterior.
 */

export type DatePickerProps = {
  /** Fecha en ISO corto. Vacío = sin elegir. */
  value: string;
  onChange: (iso: string) => void;
  id?: string;
  "aria-label"?: string;
  placeholder?: string;
  /** Marca el campo en rojo: lo usa el formulario cuando falta la fecha. */
  invalido?: boolean;
  /** `sm` para adentro de una fila de tabla. */
  size?: "default" | "sm";
  className?: string;
};

function aDate(iso: string): Date | undefined {
  if (!iso) return undefined;
  const [a, m, d] = iso.split("-").map(Number);
  if (!a || !m || !d) return undefined;
  return new Date(a, m - 1, d, 12);
}

function aISO(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

export function DatePicker({
  value,
  onChange,
  id,
  placeholder = "Elegir fecha",
  invalido,
  size = "default",
  className,
  ...props
}: DatePickerProps) {
  const [abierto, setAbierto] = useState(false);
  const fecha = aDate(value);

  return (
    <Popover open={abierto} onOpenChange={setAbierto}>
      <PopoverTrigger
        id={id}
        aria-label={props["aria-label"]}
        aria-invalid={invalido || undefined}
        className={cn(
          "border-border bg-background inline-flex w-full items-center gap-2 rounded-md border px-4",
          "hover:border-border-strong focus-visible:border-accent-text focus-visible:outline-none",
          size === "sm"
            ? "h-10 px-3 text-[15px]"
            : "h-14 text-[16px] md:h-11 md:text-[15px]",
          fecha ? "text-text-primary" : "text-text-muted",
          invalido && "border-danger-foreground",
          className,
        )}
      >
        <RiCalendarLine size={16} aria-hidden className="text-text-muted" />
        <span data-numeric>{fecha ? formatDate(value) : placeholder}</span>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={es}
          defaultMonth={fecha}
          selected={fecha}
          onSelect={(d) => {
            if (!d) return;
            onChange(aISO(d));
            // Elegido el día no queda nada más que hacer acá adentro.
            setAbierto(false);
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
