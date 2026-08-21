import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge no conoce nuestra escala tipográfica, y por defecto asume que
 * cualquier `text-loquesea` desconocido es un COLOR. Con eso, `text-metric`
 * chocaba contra `text-text-primary` en el mismo `cn()` y ganaba el color: el
 * número de valuación salía a 15px en vez de 44px, pero solo dentro de los
 * componentes que usan `cn()` — en el JSX suelto andaba bien, que es lo que
 * hacía difícil de ver el bug.
 *
 * Declarar los tamaños acá lo arregla para toda la app de una vez. Cada nombre
 * nuevo en la escala de `@theme` va también en esta lista.
 */
const FONT_SIZES = [
  "metric-xl",
  "metric",
  "display",
  "h1",
  "h2",
  "h3",
  "body-sm",
  "body",
  "caption",
  "label",
];

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: FONT_SIZES }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
