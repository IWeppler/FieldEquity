import { redirect } from "next/navigation";

/**
 * Las compras se ven junto con las ventas, en una sola tabla. Esta ruta queda
 * para que los links viejos lleguen filtrados a las compras.
 */
export default function ComprasPage() {
  redirect("/operaciones/ventas?tipo=compra");
}
