import { Panel } from "@/components/dashboard/panel";
import type { TrimestreProyectado } from "@/lib/proyeccion";
import { formatHead, formatKg } from "@/lib/format";

/**
 * Qué hacienda va a estar disponible, trimestre por trimestre.
 *
 * No es un pronóstico: es aritmética sobre el stock que ya existe. Las vacas
 * preñadas hoy son terneros dentro de seis meses y esos terneros son novillos
 * vendibles en dos años —- la biología no es una opinión.
 *
 * Lo que acá NO se proyecta es el precio. Poner un resultado esperado en el
 * dashboard es asumir una hipótesis de mercado y ofrecérsela como certeza a
 * alguien que sabe que no se puede hacer. Cantidades sí, precios nunca; y donde
 * el precio es inevitable, el sistema muestra escenarios.
 */
export function ProduccionComprometida({
  periodos,
}: {
  periodos: TrimestreProyectado[];
}) {
  const conAlgo = periodos.filter((p) => p.cabezas > 0 || p.nacimientos > 0);

  return (
    <Panel
      label="Producción comprometida"
      aside="cabezas, no pesos"
      bodyClassName="flex flex-col"
    >
      <div className="flex-1 overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-border border-b">
              <th className="text-label text-text-muted px-4 py-2 text-left uppercase">
                Trimestre
              </th>
              <th className="text-label text-text-muted px-4 py-2 text-left uppercase">
                Llega a peso de venta
              </th>
              <th className="text-label text-text-muted px-4 py-2 text-right uppercase">
                Cabezas
              </th>
              <th className="text-label text-text-muted px-4 py-2 text-right uppercase">
                Kilos
              </th>
              <th className="text-label text-text-muted px-4 py-2 text-right uppercase">
                Nacimientos
              </th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {conAlgo.map((p) => (
              <tr key={p.desde}>
                <td className="text-body-sm text-text-primary px-4 py-2 whitespace-nowrap">
                  {p.etiqueta}
                </td>
                <td className="text-body-sm text-text-secondary px-4 py-2">
                  {p.disponibles.length > 0
                    ? p.disponibles
                        .map((d) => `${d.categoria} ${formatHead(d.cabezas)}`)
                        .join(" · ")
                    : "—"}
                </td>
                <td
                  data-numeric
                  className="text-body-sm text-text-primary px-4 py-2 text-right"
                >
                  {p.cabezas > 0 ? formatHead(p.cabezas) : "—"}
                </td>
                <td
                  data-numeric
                  className="text-body-sm text-text-secondary px-4 py-2 text-right"
                >
                  {p.kilos > 0
                    ? formatKg(p.kilos, { unit: false, decimals: 0 })
                    : "—"}
                </td>
                <td
                  data-numeric
                  className="text-body-sm text-accent-text px-4 py-2 text-right font-semibold"
                >
                  {p.nacimientos > 0 ? formatHead(p.nacimientos) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-border border-t px-4 py-3">
        <p className="text-caption text-text-muted">
          Sale del inventario y de los tactos ya hechos: cuántos animales van a
          estar, no cuánto van a valer. El sistema no proyecta precios.
        </p>
      </div>
    </Panel>
  );
}
