import type { Campo } from "@/lib/fixtures";

/**
 * Superficie, capital y renta cuando los campos son varios y una parte está
 * arrendada.
 *
 * Tres números que se parecen y no son lo mismo:
 *
 *   - **Propias**: todas las hectáreas del dueño. Son el capital.
 *   - **Arrendadas**: las que le dio a un tercero. Siguen siendo capital —- se
 *     prestan, no se pierden —- pero rinden renta, no terneros.
 *   - **Ganaderas**: propias menos arrendadas. Son las que sostienen el rodeo,
 *     y por lo tanto la base de toda cifra productiva por hectárea.
 *
 * Usar propias donde va ganaderas hace ver la carga más liviana de lo que es;
 * usar ganaderas donde va capital borra un activo que existe. Por eso son tres
 * funciones distintas y no un solo `hectareas`.
 */

export function hectareasPropias(campos: Campo[]): number {
  return campos.reduce((a, c) => a + (c.hectareas ?? 0), 0);
}

export function hectareasArrendadas(campos: Campo[]): number {
  return campos.reduce((a, c) => a + c.hectareasArrendadas, 0);
}

/** Las que quedan para la hacienda. */
export function hectareasGanaderas(campos: Campo[]): number {
  return campos.reduce(
    (a, c) => a + Math.max(0, (c.hectareas ?? 0) - c.hectareasArrendadas),
    0,
  );
}

/**
 * Capital en tierra: todas las hectáreas propias a su tasación, arrendadas
 * incluidas. La tierra dada en arrendamiento no deja de ser del dueño.
 */
export function valorDeLosCampos(campos: Campo[]): number {
  return campos.reduce(
    (a, c) => a + (c.hectareas ?? 0) * (c.valorPorHectarea ?? 0),
    0,
  );
}

/**
 * Renta anual del arrendamiento.
 *
 * Va separada del resultado ganadero a propósito: es lo que rinde la tierra por
 * ser tierra. Sumarla a las ventas esconde justo la pregunta que importa —- si
 * el negocio gana criando o solamente por tener el campo.
 */
export function rentaAnual(campos: Campo[]): number {
  return campos.reduce(
    (a, c) => a + c.hectareasArrendadas * (c.rentaPorHectarea ?? 0),
    0,
  );
}

/** Retorno de lo arrendado sobre el capital que representa esa fracción. */
export function retornoDelArrendamiento(campos: Campo[]): number | null {
  const capitalArrendado = campos.reduce(
    (a, c) => a + c.hectareasArrendadas * (c.valorPorHectarea ?? 0),
    0,
  );
  if (capitalArrendado === 0) return null;
  return rentaAnual(campos) / capitalArrendado;
}

/**
 * La tasación más vieja de las que entran en el capital.
 *
 * Se muestra esa y no la más nueva: la antigüedad del dato la marca el peor de
 * los campos, igual que una cadena la marca su eslabón más débil.
 */
export function tasadoAlMasViejo(campos: Campo[]): string | null {
  const fechas = campos
    .map((c) => c.tasadoAl)
    .filter((f): f is string => Boolean(f))
    .sort();
  return fechas[0] ?? null;
}

/** Campos sin superficie cargada. Es lo que falta para que las cuentas cierren. */
export function camposIncompletos(campos: Campo[]): Campo[] {
  return campos.filter((c) => !c.hectareas);
}
