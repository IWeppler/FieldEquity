"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/primitives/button";

/**
 * Guardar en la base, con el estado a la vista.
 *
 * Los editores de esta pantalla trabajan sobre estado local —- se agregan tres
 * potreros y recién ahí se guarda—- así que hace falta un momento explícito de
 * escritura. Guardar mientras se tipea sería peor: cada tecla escribiría una
 * versión a medias de un dato del que depende media app.
 *
 * Después de guardar se refresca la ruta: los catálogos los leen otras
 * pantallas, y quedarse con la versión vieja en memoria es cómo aparecen dos
 * verdades distintas del mismo número.
 */
export function BotonGuardar({
  onGuardar,
  etiqueta = "Guardar cambios",
  deshabilitado = false,
  ayuda,
}: {
  onGuardar: () => Promise<{ ok: true } | { error: string }>;
  etiqueta?: string;
  deshabilitado?: boolean;
  /** Qué se rompe si esto se guarda mal. Se muestra al lado del botón. */
  ayuda?: string;
}) {
  const router = useRouter();
  const [enCurso, iniciar] = useTransition();
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState(false);

  function guardar() {
    iniciar(async () => {
      setMensaje(null);
      const r = await onGuardar();
      if ("error" in r) {
        setError(true);
        setMensaje(r.error);
        return;
      }
      setError(false);
      setMensaje("Guardado.");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="sm" onClick={guardar} disabled={deshabilitado || enCurso}>
        {enCurso ? "Guardando…" : etiqueta}
      </Button>
      {mensaje && (
        <p
          className={
            error
              ? "text-body-sm text-danger-foreground"
              : "text-body-sm text-accent-text"
          }
        >
          {mensaje}
        </p>
      )}
      {!mensaje && ayuda && (
        <p className="text-caption text-text-muted">{ayuda}</p>
      )}
    </div>
  );
}
