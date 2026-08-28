import { ConteoEditor } from "@/components/hacienda/conteo-editor";
import { Reconciliacion } from "@/components/hacienda/reconciliacion";
import { traerCategorias, traerPotreros } from "@/lib/datos/catalogos";
import { fechasDeConteo, reconciliar } from "@/lib/datos/existencias";
import { formatDate, formatHead } from "@/lib/format";

/**
 * Existencias: cargar el conteo y ver si cierra.
 *
 * Las dos cosas viven en la misma pantalla a propósito. Cargar un conteo y no
 * ver enseguida qué diferencia tiene contra los movimientos es cargarlo a
 * ciegas: la diferencia es el único control de calidad que tiene el número de
 * cabezas, y es lo primero que se pregunta cualquiera que audite el stock.
 */
export default async function ExistenciasPage(
  props: PageProps<"/hacienda/existencias">,
) {
  const params = await props.searchParams;

  const [categorias, potreros, fechas] = await Promise.all([
    traerCategorias(),
    traerPotreros(),
    fechasDeConteo(),
  ]);

  const elegida =
    (Array.isArray(params.fecha) ? params.fecha[0] : params.fecha) ??
    fechas[0]?.fecha;

  const reconciliacion = elegida ? await reconciliar(elegida) : null;
  const hoy = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="text-h2 text-text-primary mb-1">Cargar un conteo</h2>
        <p className="text-body-sm text-text-secondary mb-4">
          Un conteo es un hecho con fecha, igual que una venta: no pisa al
          anterior. El de apertura es el que habilita medir producción, porque
          es contra él que se mide cuánto engordó el rodeo.
        </p>
        <ConteoEditor
          categorias={categorias}
          potreros={potreros}
          fechaSugerida={hoy}
        />
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-1">
          Reconciliación de existencias
        </h2>
        <p className="text-body-sm text-text-secondary mb-4">
          Lo que se contó contra lo que dicen los movimientos. En una planilla
          esto no puede diferir —- el stock ES la suma de movimientos —- y por
          eso nadie ve las cabezas que se pierden en el camino.
        </p>

        {fechas.length > 1 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {fechas.map((f) => (
              <a
                key={f.fecha}
                href={`?fecha=${f.fecha}`}
                className={
                  f.fecha === elegida
                    ? "border-accent-text text-body-sm text-text-primary rounded-md border px-3 py-1.5 font-medium"
                    : "border-border text-body-sm text-text-secondary hover:border-border-strong rounded-md border px-3 py-1.5"
                }
              >
                {formatDate(f.fecha)} · {formatHead(f.cabezas)}
              </a>
            ))}
          </div>
        )}

        {reconciliacion ? (
          <Reconciliacion datos={reconciliacion} />
        ) : (
          <p className="text-body-sm text-text-secondary">
            Todavía no hay ningún conteo cargado. Sin un punto de partida, los
            movimientos no alcanzan para saber cuántas cabezas hay.
          </p>
        )}
      </section>
    </div>
  );
}
