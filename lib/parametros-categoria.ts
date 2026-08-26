/**
 * Peso promedio y equivalente vaca, por categoría.
 *
 * Son los dos parámetros que convierten un conteo de cabezas en agronomía:
 *
 *   - **Peso promedio**: sin él no hay kilos de inventario, y sin kilos de
 *     inventario no hay producción. Kilos vendidos NO es producción: un campo
 *     puede vender poco y haber producido muchísimo porque retuvo hacienda.
 *   - **Equivalente vaca**: cuánto come cada categoría medido contra una vaca
 *     de cría de 400 kg que desteta un ternero. Es la base de la carga animal,
 *     que es lo que distingue un campo bien manejado de uno que solamente tiene
 *     mucha hacienda encima.
 *
 * Los valores de acá son de referencia (escala de Cocimano, INTA) y están para
 * que el sistema calcule desde el primer día. El peso real del rodeo lo sabe
 * quien lo mira todos los días: los dos se editan en Configuración.
 */

export type ParametroCategoria = {
  categoria: string;
  /** Peso vivo promedio, en kilos. */
  pesoKg: number;
  /** EV contra una vaca de cría de 400 kg. */
  equivalenteVaca: number;
  /**
   * Si la categoría se puede vender sin romper el negocio.
   *
   * `estructural` es capital del que depende la producción futura: los
   * vientres y los toros se pueden vender —- técnicamente son mercadería —-
   * pero el año que viene no hay terneros. `realizable` se vende en 90 días
   * sin consecuencias.
   */
  liquidez: "estructural" | "realizable";
  /**
   * Meses hasta que la categoría llega a peso de venta. Null en las
   * estructurales, que no se venden.
   */
  mesesAVenta: number | null;
};

export const PARAMETROS_POR_DEFECTO: ParametroCategoria[] = [
  {
    categoria: "Vaca de cría",
    pesoKg: 430,
    equivalenteVaca: 1.0,
    liquidez: "estructural",
    mesesAVenta: null,
  },
  // La vaquillona es el vientre del año que viene: venderla es vender la
  // producción futura, no stock sobrante.
  {
    categoria: "Vaquillona",
    pesoKg: 320,
    equivalenteVaca: 0.7,
    liquidez: "estructural",
    mesesAVenta: null,
  },
  {
    categoria: "Novillo",
    pesoKg: 400,
    equivalenteVaca: 0.95,
    liquidez: "realizable",
    mesesAVenta: 3,
  },
  {
    categoria: "Novillito",
    pesoKg: 290,
    equivalenteVaca: 0.75,
    liquidez: "realizable",
    mesesAVenta: 9,
  },
  {
    categoria: "Ternero",
    pesoKg: 175,
    equivalenteVaca: 0.5,
    liquidez: "realizable",
    mesesAVenta: 18,
  },
  {
    categoria: "Ternera",
    pesoKg: 168,
    equivalenteVaca: 0.5,
    liquidez: "realizable",
    mesesAVenta: 18,
  },
  {
    categoria: "Toro",
    pesoKg: 680,
    equivalenteVaca: 1.2,
    liquidez: "estructural",
    mesesAVenta: null,
  },
];

/**
 * El parámetro de una categoría. Si no está configurada, cae en la vaca de
 * cría: es el peor default posible salvo inventar un número, y al menos no
 * hace desaparecer animales de la carga.
 */
export function parametroDe(
  categoria: string,
  parametros: readonly ParametroCategoria[] = PARAMETROS_POR_DEFECTO,
): ParametroCategoria {
  return (
    parametros.find((p) => p.categoria === categoria) ?? {
      categoria,
      pesoKg: 430,
      equivalenteVaca: 1,
      liquidez: "estructural",
      mesesAVenta: null,
    }
  );
}
