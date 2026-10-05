/**
 * Nombres de los tipos de evento del calendario. Aparte del lector de datos
 * porque lo usan también los formularios del navegador, que no pueden
 * importar nada que toque cookies del servidor.
 */
export const ROTULO_TIPO: Record<string, string> = {
  destete: "Destete",
  tacto: "Tacto",
  servicio: "Servicio",
  sanidad: "Sanidad",
  venta: "Venta",
  cobro: "Cobro",
  pago: "Pago",
  compra: "Compra",
  conteo: "Conteo",
  otro: "Otro",
};
