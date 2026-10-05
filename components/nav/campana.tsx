"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RiNotification3Line } from "@remixicon/react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { marcarLeidas } from "@/app/(app)/acciones-notificaciones";
import type { Notificacion } from "@/lib/datos/notificaciones";
import { cn } from "@/lib/utils";

/**
 * La campana del navbar: cuotas que vencen, que hay que confirmar o que están
 * demoradas, y lo que pasa en el calendario.
 *
 * Abrir una notificación la marca como leída y lleva a donde se resuelve. Las
 * leídas siguen en la lista, atenuadas, hasta que el hecho deja de existir
 * (la cuota se cobró, el evento pasó).
 */

const PUNTO: Record<Notificacion["nivel"], string> = {
  alerta: "bg-debt-foreground",
  aviso: "bg-warning-foreground",
  info: "bg-info-foreground",
};

export function Campana({ notificaciones }: { notificaciones: Notificacion[] }) {
  const router = useRouter();
  const [, iniciar] = useTransition();
  const sinLeer = notificaciones.filter((n) => !n.leida);
  const hayAlerta = sinLeer.some((n) => n.nivel === "alerta");

  function leer(claves: string[]) {
    iniciar(async () => {
      await marcarLeidas(claves);
      router.refresh();
    });
  }

  return (
    <Popover>
      <PopoverTrigger
        aria-label={
          sinLeer.length
            ? `Notificaciones: ${sinLeer.length} sin leer`
            : "Notificaciones"
        }
        className="text-text-muted hover:bg-surface hover:text-text-primary focus-visible:outline-accent-text relative flex size-9 shrink-0 items-center justify-center rounded-md press focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <RiNotification3Line size={19} aria-hidden />
        {sinLeer.length > 0 && (
          <span
            data-numeric
            className={cn(
              "text-background absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-4 font-semibold",
              hayAlerta ? "bg-debt-foreground" : "bg-accent-text",
            )}
          >
            {sinLeer.length > 9 ? "9+" : sinLeer.length}
          </span>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="end"
        className="border-border bg-background w-[22rem] max-w-[calc(100vw-2rem)] gap-0 rounded-lg border p-0 shadow-md ring-0"
      >
        <div className="border-border flex items-center justify-between gap-3 border-b px-4 py-2.5">
          <p className="text-body-sm text-text-primary font-semibold">
            Notificaciones
          </p>
          {sinLeer.length > 0 && (
            <button
              type="button"
              onClick={() => leer(sinLeer.map((n) => n.clave))}
              className="text-caption text-accent-text hover:underline"
            >
              Marcar todas como leídas
            </button>
          )}
        </div>

        {notificaciones.length === 0 ? (
          <p className="text-body-sm text-text-secondary px-4 py-6">
            Nada para mirar por ahora.
          </p>
        ) : (
          <ul className="divide-border max-h-[26rem] divide-y overflow-y-auto overscroll-contain">
            {notificaciones.map((n) => (
              <li key={n.clave}>
                <Link
                  href={n.href}
                  onClick={() => !n.leida && leer([n.clave])}
                  className={cn(
                    "hover:bg-surface flex gap-3 px-4 py-3 transition-colors",
                    n.leida && "opacity-60",
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      n.leida ? "bg-border-strong" : PUNTO[n.nivel],
                    )}
                    aria-hidden
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-body-sm text-text-primary font-medium">
                      {n.titulo}
                    </span>
                    <span className="text-caption text-text-secondary">
                      {n.cuerpo}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
