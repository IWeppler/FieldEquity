import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Configuración, partida en grupos.
 *
 * Eran trece secciones seguidas en una sola columna y no se entendía nada: la
 * tasación de la tierra quedaba entre los compradores y el calendario, y el uso
 * de los campos aparecía diez pantallazos abajo de los campos.
 *
 * El corte es por PREGUNTA, no por tabla: qué tierra hay, qué hacienda, cómo se
 * mide la plata, qué dice el contrato, cómo se ordenan las campañas. Cada grupo
 * junta lo que se toca junto —- cambiar un campo casi siempre implica revisar
 * su uso y su tasación.
 *
 * El grupo elegido viaja en la URL para que se pueda mandar el link de una
 * pantalla concreta y para que volver atrás funcione.
 */

export type GrupoConfig = {
  id: string;
  titulo: string;
  /** Qué se decide en este grupo, en una línea. */
  descripcion: string;
};

export const GRUPOS: GrupoConfig[] = [
  {
    id: "campo",
    titulo: "Campo",
    descripcion:
      "Qué tierra hay, para qué se usa cada campo y cuánto vale. De acá salen el capital y el denominador de todo lo agronómico.",
  },
  {
    id: "hacienda",
    titulo: "Hacienda",
    descripcion:
      "Las categorías del ganado y los parámetros que convierten cabezas en kilos y en equivalentes vaca.",
  },
  {
    id: "plata",
    titulo: "Plata",
    descripcion:
      "Rubros de gasto, compradores y con qué dólar se convierte todo.",
  },
  {
    id: "alquiler",
    titulo: "Alquiler",
    descripcion:
      "El contrato de Don Pancho y cada cobro con su precio de mercadería.",
  },
  {
    id: "ejercicios",
    titulo: "Ejercicios",
    descripcion:
      "Las fechas de cada campaña y con qué capital abre. Es contra eso que se mide el retorno.",
  },
];

export function grupoElegido(
  param: string | string[] | undefined,
): GrupoConfig {
  const buscado = Array.isArray(param) ? param[0] : param;
  return GRUPOS.find((g) => g.id === buscado) ?? GRUPOS[0];
}

/** La fila de grupos, arriba de todo. */
export function NavGrupos({ activo }: { activo: string }) {
  return (
    <nav aria-label="Secciones de configuración" className="overflow-x-auto">
      <ul className="border-border flex min-w-max gap-1 border-b">
        {GRUPOS.map((g) => {
          const esActivo = g.id === activo;
          return (
            <li key={g.id}>
              <Link
                href={`?seccion=${g.id}`}
                aria-current={esActivo ? "page" : undefined}
                className={cn(
                  "text-body-sm -mb-px flex h-10 items-center border-b-2 px-4 transition-colors",
                  esActivo
                    ? "border-accent-text text-text-primary font-semibold"
                    : "hover:text-text-primary border-transparent text-text-secondary",
                )}
              >
                {g.titulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Una sección adentro de un grupo.
 *
 * El título va con su porqué debajo: en esta pantalla, cada campo que se toca
 * mueve un número en otra pantalla, y el que la usa no tiene por qué saberlo de
 * memoria.
 */
export function Seccion({
  titulo,
  children,
  descripcion,
}: {
  titulo: string;
  descripcion?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="bg-background p-5">
      <h2 className="text-h3 text-text-primary mb-1">{titulo}</h2>
      {descripcion && (
        <p className="text-body-sm text-text-secondary mb-4">{descripcion}</p>
      )}
      {children}
    </section>
  );
}
