/**
 * Cómo se escribe cada rol en pantalla.
 *
 * En la base los roles viajan en minúscula y sin acentos, que es lo cómodo para
 * un CHECK y para comparar. Acá se traducen a cómo se llaman las personas entre
 * ellas: el dueño del campo es el Propietario, no "propietario".
 */
export const ROTULO_ROL: Record<string, string> = {
  administrador: "Administrador",
  propietario: "Propietario",
  it: "IT",
  inversor: "Inversor",
};

export function rotularRol(rol: string | null): string {
  if (!rol) return "Sin rol asignado";
  return ROTULO_ROL[rol] ?? rol;
}
