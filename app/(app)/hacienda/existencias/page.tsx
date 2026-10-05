import { redirect } from "next/navigation";

/**
 * Existencias se unió a Stock: el último conteo y la reconciliación viven en
 * la misma pantalla. Esta ruta queda para que los links viejos no den 404.
 */
export default async function ExistenciasPage(
  props: PageProps<"/hacienda/existencias">,
) {
  const { fecha } = await props.searchParams;
  const f = Array.isArray(fecha) ? fecha[0] : fecha;
  redirect(f ? `/hacienda/stock?fecha=${f}` : "/hacienda/stock");
}
