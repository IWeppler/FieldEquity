"use client";

import type { ReactNode } from "react";
import { RiEditLine } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/**
 * Un botón que abre un editor en un modal.
 *
 * Las pantallas de lectura (la ficha de un campo, los ejercicios) muestran los
 * datos como datos, no como una grilla de inputs. Lo que se edita se edita
 * adentro de esto, a pedido.
 */
export function ModalEditor({
  titulo,
  descripcion,
  boton,
  children,
  ancho = "sm:max-w-2xl",
}: {
  titulo: string;
  descripcion?: string;
  /** Texto del botón que lo abre. */
  boton: string;
  children: ReactNode;
  ancho?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <RiEditLine size={15} aria-hidden />
        {boton}
      </DialogTrigger>
      <DialogContent
        className={`border-border bg-background max-h-[90vh] overflow-y-auto rounded-lg border p-6 ${ancho}`}
      >
        <DialogHeader>
          <DialogTitle className="text-h2 text-text-primary tracking-normal normal-case">
            {titulo}
          </DialogTitle>
          {descripcion && (
            <DialogDescription className="text-body-sm text-text-secondary">
              {descripcion}
            </DialogDescription>
          )}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
