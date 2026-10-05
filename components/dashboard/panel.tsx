import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { ConAyuda } from "@/components/primitives/info-tip";

/**
 * La caja de los bloques de análisis: borde suave, radio de tarjeta y un
 * encabezado con rótulo a la izquierda y contexto a la derecha.
 *
 * Existe porque el dashboard repite esa forma seis veces y el encabezado tiene
 * que quedar idéntico en todas: si un panel pone el rótulo con una escala propia,
 * la grilla deja de leerse como una sola pieza.
 */
export function Panel({
  label,
  aside,
  ayuda,
  children,
  className,
  bodyClassName,
  nivel = 2,
}: {
  label: string;
  /**
   * Nivel del título. 2 en páginas sueltas; 3 cuando el panel vive dentro de
   * una <Seccion>, que ya pone el h2. Se ve igual en los dos casos: cambia la
   * estructura que lee un lector de pantalla, no el diseño.
   */
  nivel?: 2 | 3;
  /** Contexto a la derecha del rótulo: unidades, período, leyenda. */
  aside?: ReactNode;
  /** Qué muestra el panel y de dónde salen los números. */
  ayuda?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        // Columna flex y no bloque: en una fila de paneles, la grilla los
        // estira todos al alto del más alto, y el cuerpo tiene que poder
        // ocupar ese sobrante en vez de dejar un hueco muerto abajo.
        "border-border bg-card flex flex-col overflow-hidden rounded-lg border shadow-elev-1",
        className,
      )}
    >
      <header className="border-border-subtle flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b px-[var(--panel-padding)] py-4">
        <Titulo nivel={nivel} className="text-body-sm text-text-primary font-semibold">
          <ConAyuda ayuda={ayuda}>{label}</ConAyuda>
        </Titulo>
        {aside && <div className="text-caption text-text-muted">{aside}</div>}
      </header>
      <div className={cn("min-h-0 flex-1", bodyClassName)}>{children}</div>
    </section>
  );
}

/**
 * Pie de panel sobre --accent-tint, para el total o el promedio de lo que la
 * lista de arriba viene desglosando.
 */
export function PiePanel({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="border-border bg-accent-tint flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t px-4 py-2.5">
      <span className="text-caption text-text-secondary">{label}</span>
      <span className="text-body-sm text-text-primary font-semibold">
        {value}
      </span>
    </div>
  );
}

function Titulo({
  nivel,
  className,
  children,
}: {
  nivel: 2 | 3;
  className: string;
  children: ReactNode;
}) {
  return nivel === 3 ? (
    <h3 className={className}>{children}</h3>
  ) : (
    <h2 className={className}>{children}</h2>
  );
}

/**
 * Lo que un panel muestra cuando le falta el dato.
 *
 * Antes cada panel lo escribía a mano y con márgenes distintos (py-6, py-8,
 * con y sin px-4), así que dos paneles vacíos lado a lado no alineaban el
 * texto. El texto dice qué falta y dónde se carga, nunca solo "sin datos".
 *
 * `sinMargenLateral` para cuerpos que ya traen su propio px-4.
 */
export function PanelVacio({
  children,
  sinMargenLateral = false,
}: {
  children: ReactNode;
  sinMargenLateral?: boolean;
}) {
  return (
    <p
      className={cn(
        "text-body-sm text-text-secondary max-w-[52ch] py-6",
        !sinMargenLateral && "px-4",
      )}
    >
      {children}
    </p>
  );
}

/**
 * Un grupo de paneles con su título: "Patrimonio", "Riesgo".
 *
 * El dashboard tiene diez paneles; sin títulos de sección se leía como una
 * pared pareja y había que entrar a cada panel para saber de qué hablaba. El
 * título va a 17px —- más grande que el rótulo de panel,
 * más chico que las cifras —- y la descripción dice qué pregunta responde el
 * grupo, no qué gráficos tiene.
 *
 * Adentro, los paneles van con `nivel={3}`.
 */
export function Seccion({
  id,
  titulo,
  descripcion,
  children,
}: {
  id: string;
  titulo: string;
  descripcion?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <header className="flex flex-col gap-0.5">
        <h2 id={id} className="text-h2 text-text-primary font-semibold">
          {titulo}
        </h2>
        {descripcion && (
          <p className="text-body-sm text-text-muted">{descripcion}</p>
        )}
      </header>
      <div className="flex flex-col gap-[var(--section-gap)]">{children}</div>
    </section>
  );
}
