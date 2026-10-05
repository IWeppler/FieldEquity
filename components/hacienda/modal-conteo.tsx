"use client";

import { useState } from "react";
import { RiAddLine } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ConteoEditor } from "@/components/hacienda/conteo-editor";

/**
 * El formulario de conteo en un modal.
 *
 * Cargar un conteo es algo que pasa pocas veces al año: no merece ocupar la
 * pantalla de stock todo el tiempo. Se abre, se carga, se guarda y al cerrar
 * la tabla de abajo ya muestra el conteo nuevo.
 */
export function ModalConteo({
  categorias,
  potreros,
  fechaSugerida,
}: {
  categorias: { id: string; nombre: string; pesoPromedioKg: number | null }[];
  potreros: { id: string; nombre: string }[];
  fechaSugerida: string;
}) {
  const [abierto, setAbierto] = useState(false);

  return (
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <DialogTrigger render={<Button size="sm" />}>
        <RiAddLine size={16} aria-hidden />
        Cargar un conteo
      </DialogTrigger>

      <DialogContent className="border-border bg-background max-h-[90vh] overflow-y-auto rounded-lg border p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-h2 text-text-primary tracking-normal normal-case">
            Cargar un conteo
          </DialogTitle>
          <DialogDescription className="text-body-sm text-text-secondary">
            Un conteo es un hecho con fecha: no pisa al anterior. El de
            apertura es el que habilita medir producción, porque es contra él
            que se mide cuánto engordó el ganado.
          </DialogDescription>
        </DialogHeader>

        {/* Montado solo con el modal abierto: al volver a abrir arranca en
            blanco y no con el conteo de la vez anterior. */}
        {abierto && (
          <ConteoEditor
            categorias={categorias}
            potreros={potreros}
            fechaSugerida={fechaSugerida}
            onGuardado={() => setAbierto(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
