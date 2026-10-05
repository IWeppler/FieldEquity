import {
  type RemixiconComponentType,
  RiDashboardLine,
  RiSeedlingLine,
  RiExchangeDollarLine,
  RiSettings3Line,
  RiUploadCloud2Line,
  RiArchiveLine,
  RiCalendarEventLine,
  RiLandscapeLine,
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
  icon: RemixiconComponentType;
  /** A qué bloque del sidebar pertenece. */
  seccion: SeccionNav;
  sub?: NavItem[];
};

/**
 * Los bloques del sidebar, por cómo se usa cada área y no por orden
 * alfabético: lo que se toca todos los días arriba, lo que se mira de vez en
 * cuando en el medio, y lo del sistema abajo de todo, junto a salir.
 */
export type SeccionNav = "resumen" | "dia" | "patrimonio" | "sistema";

export const SECCIONES: { id: SeccionNav; label: string }[] = [
  { id: "resumen", label: "Resumen" },
  { id: "dia", label: "Día a día" },
  { id: "patrimonio", label: "Patrimonio y cierre" },
  { id: "sistema", label: "Sistema" },
];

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
    icon: RiDashboardLine,
    seccion: "resumen",
    sub: [
      { href: "/dashboard", label: "Vista actual" },
      { href: "/dashboard/inversor", label: "Vista inversor" },
    ],
  },
  {
    href: "/hacienda",
    label: "Hacienda",
    short: "Hacienda",
    icon: RiSeedlingLine,
    seccion: "dia",
    sub: [
      { href: "/hacienda/stock", label: "Stock" },
      { href: "/hacienda/movimientos", label: "Movimientos" },
      { href: "/hacienda/produccion", label: "Producción" },
    ],
  },
  {
    href: "/operaciones",
    label: "Operaciones",
    short: "Operaciones",
    icon: RiExchangeDollarLine,
    seccion: "dia",
    sub: [
      { href: "/operaciones/ventas", label: "Compras y ventas" },
      { href: "/operaciones/cobranzas", label: "Cobranzas" },
      { href: "/operaciones/alquileres", label: "Alquileres" },
      { href: "/operaciones/gastos", label: "Gastos" },
      { href: "/operaciones/cuenta-particular", label: "Cuenta particular" },
      { href: "/operaciones/revision", label: "Planilla vs. papel" },
    ],
  },
  {
    href: "/campos",
    label: "Campos",
    short: "Campos",
    icon: RiLandscapeLine,
    seccion: "patrimonio",
  },
  {
    href: "/calendario",
    label: "Calendario",
    short: "Calendario",
    icon: RiCalendarEventLine,
    seccion: "dia",
  },
  {
    href: "/ejercicios",
    label: "Ejercicios",
    short: "Ejercicios",
    icon: RiArchiveLine,
    seccion: "patrimonio",
  },
  {
    href: "/importar",
    label: "Importar",
    short: "Importar",
    icon: RiUploadCloud2Line,
    seccion: "sistema",
  },
  {
    href: "/ajustes",
    label: "Ajustes",
    short: "Ajustes",
    icon: RiSettings3Line,
    seccion: "sistema",
  },
];

/**
 * Pantallas de detalle que no son una pestaña: cuelgan de otra sección y el
 * breadcrumb tiene que decir de cuál. Sin esto, una liquidación abierta desde
 * Ventas diría "Operaciones" y nada más, y no habría forma de volver un paso.
 */
const DETALLES: { prefijo: string; padre: string; label: string }[] = [
  {
    prefijo: "/operaciones/liquidaciones/",
    padre: "/operaciones/ventas",
    label: "Liquidación",
  },
  { prefijo: "/operaciones/ventas/", padre: "/operaciones/ventas", label: "Venta" },
];

export type Miga = { href: string; label: string };

/**
 * El camino hasta la pantalla actual: área, sección y detalle. El último
 * tramo es donde estás; los anteriores son links para volver.
 */
export function migasDe(pathname: string): Miga[] {
  const area = areaForPath(pathname);
  if (!area) return [];
  const migas: Miga[] = [{ href: area.href, label: area.label }];

  const detalle = DETALLES.find((d) => pathname.startsWith(d.prefijo));
  const seccion = area.sub?.find((s) =>
    s.href === subActivaDe(detalle ? detalle.padre : pathname, area.sub ?? []),
  );
  if (seccion) migas.push({ href: seccion.href, label: seccion.label });
  if (detalle) migas.push({ href: pathname, label: detalle.label });

  return migas;
}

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

/** La subsección más específica gana cuando una ruta contiene a otra. */
export function subActivaDe(pathname: string, items: NavItem[]): string | null {
  return items
    .filter((item) => isActive(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href ?? null;
}
