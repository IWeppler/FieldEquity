"use client";

import { useState } from "react";
import { RiAddLine, RiCheckLine } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { Field, Input } from "@/components/primitives/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function ControlPlayground() {
  const [abierto, setAbierto] = useState(false);
  const [guardado, setGuardado] = useState(false);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="border-border bg-card rounded-lg border p-5">
        <h3 className="text-h3 font-semibold">Acciones</h3>
        <p className="text-caption text-text-muted mt-1">Probá el foco con Tab, la confirmación y el diálogo.</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button onClick={() => setAbierto(true)}><RiAddLine size={17} aria-hidden />Registrar movimiento</Button>
          <Button variant="outline" onClick={() => setGuardado(true)}>{guardado && <RiCheckLine size={16} aria-hidden />}{guardado ? "Guardado" : "Guardar ejemplo"}</Button>
          <Button variant="ghost" onClick={() => setGuardado(false)}>Restablecer</Button>
          <Button variant="destructive" disabled>Eliminar</Button>
        </div>
        <p role="status" className="text-caption text-accent-text mt-4 min-h-5">{guardado ? "Confirmación de ejemplo. No se modificaron datos." : ""}</p>
        <div className="border-border-subtle mt-3 flex flex-wrap items-center gap-3 border-t pt-4">
          <Button size="sm" variant="outline" onClick={() => setAbierto(true)}>Compacto · 32 px</Button>
          <Button size="field" onClick={() => setAbierto(true)}>Acción de formulario</Button>
        </div>
      </div>
      <div className="border-border bg-card rounded-lg border p-5">
        <h3 className="text-h3 mb-4 font-semibold">Campos y estados</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field htmlFor="ds-cabezas" label="Cabezas" hint="Solo números enteros"><Input id="ds-cabezas" inputMode="numeric" defaultValue="42" aria-describedby="ds-cabezas-hint" /></Field>
          <Field htmlFor="ds-categoria" label="Categoría">
            <Select defaultValue="Novillo"><SelectTrigger id="ds-categoria" className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Novillo">Novillo</SelectItem><SelectItem value="Novillito">Novillito</SelectItem><SelectItem value="Ternero">Ternero</SelectItem></SelectContent></Select>
          </Field>
          <Field htmlFor="ds-precio" label="Precio por kilo" error="El precio debe ser mayor a cero"><Input id="ds-precio" inputMode="decimal" defaultValue="0" aria-invalid="true" aria-describedby="ds-precio-error" /></Field>
          <Field htmlFor="ds-fecha" label="Ejercicio cerrado" hint="Este registro es de solo lectura"><Input id="ds-fecha" defaultValue="2024/25" disabled aria-describedby="ds-fecha-hint" /></Field>
        </div>
      </div>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar movimiento</DialogTitle><DialogDescription>Vista de ejemplo del diálogo. Los controles comparten los tokens del sistema.</DialogDescription></DialogHeader>
          <Field htmlFor="ds-nota" label="Descripción"><Input id="ds-nota" placeholder="Ej.: traslado de novillos" /></Field>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setAbierto(false)}>Cancelar</Button><Button onClick={() => { setGuardado(true); setAbierto(false); }}>Guardar ejemplo</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
