/**
 * Los grupos de gasto: lo que se elige al cargar un egreso.
 *
 * Cada grupo junta varios rubros de la base (ver migración 0024). Al cargar un
 * egreso nuevo se guarda con el rubro "principal" del grupo; el concepto dice
 * el detalle. En "Otros" el concepto es obligatorio: es lo único que explica
 * qué fue.
 *
 * Aparte del lector de datos porque lo usa también el formulario del
 * navegador.
 */
export const GRUPOS_GASTO = [
  { grupo: "Personal y sueldos", rubro: "Personal" },
  { grupo: "Alimentación y pasturas", rubro: "Alimentación" },
  { grupo: "Sanidad", rubro: "Sanidad" },
  { grupo: "Combustible y mantenimiento", rubro: "Combustible" },
  { grupo: "Viáticos", rubro: "Viáticos" },
  { grupo: "Impuestos, seguros y bancos", rubro: "Impuestos" },
  { grupo: "Profesionales y administración", rubro: "Administración" },
  { grupo: "Inversiones", rubro: "Inversiones" },
  { grupo: "Retiros de la familia", rubro: "Retiros de la familia" },
  { grupo: "Otros", rubro: "Otros" },
] as const;

export type GrupoGasto = (typeof GRUPOS_GASTO)[number]["grupo"];
