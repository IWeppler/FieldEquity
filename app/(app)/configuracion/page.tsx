import { redirect } from "next/navigation";

/**
 * Configuración se partió: el dólar y los precios de referencia están en
 * Ajustes; la tierra, el uso y el alquiler, en la ficha de cada campo; el
 * calendario y el capital de apertura, en Ejercicios. Los rubros de gasto y
 * los compradores ya no se mantienen a mano: salen de lo cargado.
 *
 * Esta ruta queda para que los links viejos no den 404.
 */
export default function ConfiguracionPage() {
  redirect("/ajustes");
}
