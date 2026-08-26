"use client";

import { useActionState } from "react";

import { iniciarSesion } from "@/app/login/acciones";
import { Button } from "@/components/primitives/button";
import { Field, Input } from "@/components/primitives/input";

/**
 * Entrada al sistema.
 *
 * Un solo formulario, sin registro: las cuentas las crea el Administrador a
 * mano y el rol se asigna en `perfiles`. Nadie se da de alta solo en el sistema
 * que lleva la contabilidad del campo.
 */
export function FormularioLogin({ volver }: { volver: string }) {
  const [estado, accion, enviando] = useActionState(iniciarSesion, {
    error: null as string | null,
  });

  return (
    <form action={accion} className="flex flex-col gap-5">
      <input type="hidden" name="volver" value={volver} />

      <Field label="Correo electrónico" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </Field>

      <Field label="Contraseña" htmlFor="password">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>

      {estado.error && (
        <p className="text-body-sm text-danger-foreground">{estado.error}</p>
      )}

      <Button type="submit" size="field" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
