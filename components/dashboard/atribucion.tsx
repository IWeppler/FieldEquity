"use client";

import { useMoneda } from "@/components/moneda/moneda-provider";
import { cn } from "@/lib/utils";
import { formatMoneda, formatPercent } from "@/lib/format";

/**
 * Origen y destino de la plata del ejercicio, en dos columnas.
 *
 * Antes esto era un puente: ventas, egresos en negativo, hacienda retenida. La
 * secuencia es correcta pero contesta la pregunta equivocada. Separado en dos
 * columnas todos los componentes son positivos —- los egresos dejan de ser un
 * número con signo menos y pasan a ser un destino —- y quedan a la vista las
 * dos preguntas que este negocio tiene que poder contestar sin explicación:
 *
 *   - **De qué depende el campo.** Cuánto del ingreso vino de vender hacienda
 *     y cuánto de la renta del alquiler, que llega neta y sin riesgo climático.
 *   - **Qué proporción se quedó adentro.** La diferencia entre cupón y retorno
 *     total: casi todo reinvertido en hacienda, muy poco salido en efectivo.
 *
 * Las dos columnas suman lo mismo por construcción —- lo que entró es lo que
 * se aplicó —- así que cada una se normaliza contra su propio total y las dos
 * miden igual de alto. Eso también fija el alto de la card: no depende de
 * cuántas filas tenga, que era lo que rompía la fila del gráfico.
 */

export type Fila = {
  label: string;
  /** Siempre positivo: acá no hay signos, hay lados. */
  monto: number;
  /** Clase de fondo del tramo. */
  color: string;
  /** True si el fondo es oscuro y el texto tiene que ir en claro. */
  oscuro?: boolean;
  /** Contexto corto: kilos, hectáreas, cuántos cobros. */
  detalle?: string;
};

function Columna({
  titulo,
  filas,
  cifra,
}: {
  titulo: string;
  filas: Fila[];
  cifra: (valor: number) => string;
}) {
  const total = filas.reduce((a, f) => a + f.monto, 0);

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-label text-text-muted uppercase">{titulo}</span>
        <span
          data-numeric
          className="text-body-sm text-text-primary font-semibold"
        >
          {cifra(total)}
        </span>
      </div>

      {/* Una sola columna apilada y no una barra por fila: el alto total es el
          100% de la plata, y cada tramo se lee como porción de ese total sin
          que nadie tenga que sumar de a tres. */}
      <div className="mt-2 flex min-h-0 flex-1 flex-col gap-0.5">
        {filas.map((f) => {
          const parte = total > 0 ? f.monto / total : 0;
          return (
            <div
              key={f.label}
              className={cn(
                "flex min-h-[46px] flex-col justify-center overflow-hidden rounded-xs px-2.5 py-1.5",
                f.color,
                f.oscuro ? "text-background" : "text-text-primary",
              )}
              // El tramo crece en proporción a su parte, con un piso para que
              // un 2% siga siendo legible en vez de una raya sin texto.
              style={{ flexGrow: Math.max(parte, 0.06) }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-caption truncate">{f.label}</span>
                <span data-numeric className="text-caption font-semibold">
                  {formatPercent(parte, 0)}
                </span>
              </div>
              <span data-numeric className="text-body-sm font-semibold">
                {cifra(f.monto)}
              </span>
              {f.detalle && (
                <span className="text-caption truncate opacity-80">
                  {f.detalle}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Atribucion({
  origen,
  destino,
  lecturas,
}: {
  origen: Fila[];
  destino: Fila[];
  /**
   * Las dos frases que la card existe para contestar. Se arman afuera porque
   * dependen del dominio —- cuál es la fuente principal, qué cuenta como
   * quedarse adentro —- y no de cómo se dibuja.
   */
  lecturas?: string[];
}) {
  const { moneda, aMostrar } = useMoneda();

  // Con símbolo: los tramos se leen sueltos —- de a uno, salteados —- y una
  // cifra pelada no dice si lo que está mirando es plata. El prefijo lo pone la
  // capa de formato, así que es el mismo que en el resto de la app.
  const cifra = (valorUSD: number) =>
    formatMoneda(aMostrar(valorUSD), moneda, { decimals: 0 });

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-3 p-4">
        <Columna titulo="Ingresos" filas={origen} cifra={cifra} />
        <Columna titulo="Adónde fue" filas={destino} cifra={cifra} />
      </div>

      {lecturas && lecturas.length > 0 && (
        <div className="border-border bg-accent-tint flex flex-wrap gap-x-6 gap-y-1 border-t px-4 py-2.5">
          {lecturas.map((l) => (
            <span key={l} className="text-caption text-text-secondary">
              {l}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
