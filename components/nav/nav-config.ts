import {
  type RemixiconComponentType,
  RiDashboardLine,
  RiSeedlingLine,
  RiExchangeDollarLine,
  RiSettings3Line,
  RiUploadCloud2Line,
  RiArchiveLine,
} from "@remixicon/react";

export type NavItem = {
  href: string;
  label: string;
};

export type NavArea = {
  href: string;
  /** Nombre completo: sidebar de desktop y título de pantalla. */
  label: string;
  /**
   * Nombre corto para la barra de mobile. Medido: a 11px en sentence case hay
   * 78px por tab en un teléfono de 390px y 70px en uno de 360px. "Operaciones"
   * entero mide 62px y entra; en mayúsculas con tracking mide 84 y no. Por eso
   * la barra no usa mayúsculas: la abreviatura que evitamos ("Opera") era peor
   * que el ahorro.
   */
  short: string;
  /** La pregunta que responde el área. Se muestra en el sidebar. */
  question: string;
  icon: RemixiconComponentType;
  sub?: NavItem[];
};

/**
 * Única fuente de verdad de la navegación. El sidebar de desktop, la barra de
 * mobile y las filas de tabs leen todos de acá: agregar un área es tocar este
 * archivo y crear la ruta, nada más.
 */
export const AREAS: NavArea[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    short: "Panel",
    question: "Patrimonio, resultado y existencias del período",
    icon: RiDashboardLine,
  },
  {
    href: "/hacienda",
    label: "Hacienda",
    short: "Hacienda",
    question: "Stock, movimientos y producción",
    icon: RiSeedlingLine,
    sub: [
      { href: "/hacienda/stock", label: "Stock" },
      { href: "/hacienda/existencias", label: "Existencias" },
      { href: "/hacienda/movimientos", label: "Movimientos" },
      { href: "/hacienda/produccion", label: "Producción" },
    ],
  },
  {
    href: "/operaciones",
    label: "Operaciones",
    short: "Operaciones",
    question: "Compras, ventas, cobranzas y gastos",
    icon: RiExchangeDollarLine,
    sub: [
      { href: "/operaciones/ventas", label: "Ventas" },
      { href: "/operaciones/compras", label: "Compras" },
      { href: "/operaciones/cobranzas", label: "Cobranzas" },
      { href: "/operaciones/gastos", label: "Gastos" },
    ],
  },
  {
    href: "/ejercicios",
    label: "Ejercicios",
    short: "Ejercicios",
    question: "Cierre de campaña y supuestos del sistema",
    icon: RiArchiveLine,
  },
  {
    href: "/importar",
    label: "Importar",
    short: "Importar",
    question: "Subir planillas de ventas, gastos y hacienda",
    icon: RiUploadCloud2Line,
  },
  {
    href: "/configuracion",
    label: "Configuración",
    short: "Config.",
    question: "Categorías, potreros y precios",
    icon: RiSettings3Line,
  },
];

/** El área a la que pertenece una URL. */
export function areaForPath(pathname: string): NavArea | undefined {
  return AREAS.find(
    (a) => pathname === a.href || pathname.startsWith(`${a.href}/`),
  );
}

/** Activo si es la ruta exacta o una hija suya. Evita que /hacienda quede activo en /hacienda/stock y viceversa. */
export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
