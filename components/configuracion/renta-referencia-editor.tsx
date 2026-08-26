"use client";

import { useState } from "react";

import { Field, Input } from "@/components/primitives/input";
import { useMoneda } from "@/components/moneda/moneda-provider";
import { hectareasGanaderas } from "@/lib/campos";
import { CAMPOS } from "@/lib/fixtures";
import { formatMoneda } from "@/lib/format";

/**
 * Lo que rinde una hectárea alquilada en la zona.
 *
 * Es la vara contra la que se mide el margen bruto por hectárea, y con eso el
 * dashboard responde la única pregunta estructural de un inversor: ¿conviene
 * producir o alquilar? Sin este número, el margen por hectárea es una cifra
 * suelta que no se puede juzgar.
 *
 * Se carga en dólares por hectárea por año, que es como se habla el
 * arrendamiento, sin importar en qué moneda esté mirando el resto del sistema.
 */
export function RentaReferenciaEditor({ inicial }: { inicial: number | null }) {
  const [renta, setRenta] = useState<number | null>(inicial);
  const { moneda, aMostrar } = useMoneda();

  const hectareas = hectareasGanaderas(CAMPOS);
  const anual = (renta ?? 0) * hectareas;

  return (
    <div className="flex flex-col gap-3">
      <div className="max-w-xs">
        <Field
          label="Renta de referencia"
          htmlFor="renta-referencia"
          hint="USD por hectárea por año, como se alquila en la zona."
        >
          <Input
            id="renta-referencia"
            type="number"
            step="1"
            inputMode="decimal"
            value={renta ?? ""}
            onChange={(e) =>
              setRenta(e.target.value === "" ? null : Number(e.target.value))
            }
          />
        </Field>
      </div>

      <p className="text-body-sm text-text-secondary">
        {renta && renta > 0 ? (
          <>
            Alquilar las {hectareas.toLocaleString("es-AR")} ha ganaderas
            rendiría{" "}
            <strong className="font-semibold">
              {formatMoneda(aMostrar(anual), moneda)}
            </strong>{" "}
            al año, sin hacienda y sin riesgo climático. Producir tiene que
            ganarle a eso.
          </>
        ) : (
          "Sin este número, el dashboard no puede comparar producir contra alquilar."
        )}
      </p>
    </div>
  );
}
