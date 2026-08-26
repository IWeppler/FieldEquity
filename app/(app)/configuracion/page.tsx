import { Suspense } from "react";

import { CamposEditor } from "@/components/configuracion/campos-editor";
import { TipoCambioPanel } from "@/components/configuracion/tipo-cambio-panel";
import { CategoriasYPrecios } from "@/components/configuracion/categorias-y-precios";
import { PotrerosEditor } from "@/components/configuracion/potreros-editor";
import { ParametrosEditor } from "@/components/configuracion/parametros-editor";
import { RentaReferenciaEditor } from "@/components/configuracion/renta-referencia-editor";
import {
  CAMPOS,
  CATEGORIAS,
  POTREROS,
  RENTA_REFERENCIA_USD_HA,
} from "@/lib/fixtures";
import { fuenteDeConversion } from "@/lib/tipo-cambio";
import {
  crearClienteServidor,
  puedeEscribir,
  sesionActual,
} from "@/lib/supabase/servidor";

/**
 * Todo lo que se configura acá es un parámetro del negocio, no una preferencia
 * de la app: los potreros son el destino de cada movimiento, las categorías son
 * el eje de todo el stock y el valor de la tierra entra en el capital contra el
 * que se mide el retorno. Por eso se edita en el lugar donde se lee, sin
 * pantallas de alta aparte.
 *
 * Los cambios viven en la sesión hasta que haya base de datos atrás: cada
 * editor guarda su propio estado y ninguno hace fetch todavía.
 */
export default async function ConfiguracionPage() {
  const supabase = await crearClienteServidor();
  const { rol } = await sesionActual();
  const fuente = await fuenteDeConversion(supabase);

  // La última cotización de cada casa: una fila por fuente, la más reciente.
  const { data: cotizaciones } = await supabase
    .from("tipo_cambio")
    .select("fuente, valor_ars_usd, compra, fecha, actualizado_at")
    .is("deleted_at", null)
    .order("fecha", { ascending: false });

  // Vienen de más nueva a más vieja. Se recorren al revés porque en un Map la
  // última asignación gana: así, para cada fuente, queda la más reciente.
  const ultimaPorFuente = [
    ...new Map(
      (cotizaciones ?? [])
        .slice()
        .reverse()
        .map((c) => [c.fuente, c] as const),
    ).values(),
  ];

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="text-h2 text-text-primary mb-1">Campos</h2>
        <p className="text-body-sm text-text-secondary mb-4">
          Los propios son el capital contra el que se mide el retorno; los
          alquilados suman superficie y nada más.
        </p>
        <CamposEditor inicial={CAMPOS} />
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-4">Potreros</h2>
        {/* El editor lee el orden de la URL con useSearchParams, así que la
            página se prerenderiza sin él y la tabla entra en el cliente. */}
        <Suspense
          fallback={
            <div className="border-border h-48 w-full animate-pulse rounded-lg border" />
          }
        >
          <PotrerosEditor inicial={POTREROS} />
        </Suspense>
      </section>

      <CategoriasYPrecios inicial={CATEGORIAS} />

      <section>
        <h2 className="text-h2 text-text-primary mb-1">
          Parámetros por categoría
        </h2>
        <p className="text-body-sm text-text-secondary mb-4">
          Peso promedio y equivalente vaca. De acá salen los kilos de inventario
          —- y con ellos la producción, que no es lo mismo que lo vendido —- y la
          carga animal.
        </p>
        <ParametrosEditor />
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-1">Producir o alquilar</h2>
        <p className="text-body-sm text-text-secondary mb-4">
          Contra qué se compara el margen bruto por hectárea.
        </p>
        <RentaReferenciaEditor inicial={RENTA_REFERENCIA_USD_HA} />
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-1">Tipo de cambio</h2>
        <p className="text-body-sm text-text-secondary mb-4">
          Toda cifra en dólares del sistema se convierte con esta cotización.
          Elegí con qué casa: es una decisión del negocio y queda guardada.
        </p>
        <TipoCambioPanel
          cotizaciones={ultimaPorFuente}
          fuente={fuente}
          puedeActualizar={puedeEscribir(rol)}
        />
      </section>
    </div>
  );
}
