import {
  traerCampos,
  traerParametrosSistema,
  traerReceptividades,
  traerUsos,
} from "./datos/catalogos";
import { receptividadVigente, superficieGanaderaHoy } from "./superficie";
import { traerEjercicios } from "./datos/ejercicios";
import { fechasDeConteo } from "./datos/existencias";
import { tipoCambioVigente } from "./tipo-cambio";
import { crearClienteServidor } from "./supabase/servidor";

/**
 * Todo lo que el sistema da por sentado, en un solo lugar.
 *
 * Un dashboard que calcula mucho arrastra supuestos, y los supuestos que no se
 * ven son los que hacen que alguien discuta un número seis meses después sin
 * poder reconstruir de dónde salió. Acá está cada uno con tres cosas: qué vale
 * hoy, de dónde salió y qué se rompe si está mal.
 *
 * El estado importa más que el valor:
 *   - `cargado`: alguien lo puso a mano o salió de un dato real.
 *   - `supuesto`: lo puso el sistema para poder calcular. Sirve, pero es
 *     provisorio y hay que confirmarlo.
 *   - `falta`: no hay valor y algo no se puede calcular por eso.
 */

export type Supuesto = {
  nombre: string;
  valor: string;
  origen: string;
  estado: "cargado" | "supuesto" | "falta";
  /** Qué número del sistema depende de esto. */
  afecta: string;
  /** Dónde se cambia. */
  donde?: string;
};

export async function traerSupuestos(): Promise<Supuesto[]> {
  const supabase = await crearClienteServidor();
  const [
    sistema,
    campos,
    ejercicios,
    conteos,
    cotizacion,
    usos,
    receptividades,
  ] = await Promise.all([
    traerParametrosSistema(),
    traerCampos(),
    traerEjercicios(),
    fechasDeConteo(),
    tipoCambioVigente(supabase),
    traerUsos(),
    traerReceptividades(),
  ]);

  const ganaderas = superficieGanaderaHoy(usos);
  const receptividad = receptividadVigente(usos, receptividades);

  const corriente = ejercicios[0];
  const sinTasacion = campos.filter((c) => !c.valorPorHectarea);
  const tasacionMasVieja = campos
    .map((c) => c.tasadoAl)
    .filter((f): f is string => Boolean(f))
    .sort()[0];

  return [
    {
      nombre: "Moneda de lectura por defecto",
      valor: "Pesos, con dólar a un click",
      origen: "Decisión de diseño",
      estado: "cargado",
      afecta: "Cómo se leen todas las cifras del período corriente",
    },
    {
      nombre: "Casa con la que se convierte",
      valor: sistema.fuenteConversion,
      origen: "Configuración › Tipo de cambio",
      estado: "cargado",
      afecta: "Toda cifra en dólares que no tenga cotización propia guardada",
      donde: "/configuracion",
    },
    {
      nombre: "Cotización vigente",
      valor: cotizacion
        ? `${cotizacion.valor.toLocaleString("es-AR")} ARS/USD · ${cotizacion.fecha}`
        : "sin cargar",
      origen: "dolarapi.com",
      estado: cotizacion
        ? cotizacion.antiguedadEnDias > 3
          ? "supuesto"
          : "cargado"
        : "falta",
      afecta: "La conversión de todo el período corriente",
      donde: "/configuracion",
    },
    {
      // Antes acá había una "renta de referencia de la zona" que había puesto
      // yo. Se eliminó: el alquiler de Don Pancho es el comparable real, y
      // lo único que queda como parámetro es de qué mercado sale el precio.
      nombre: "Fuente del precio de la mercadería",
      valor: sistema.fuentePrecioCommodity,
      origen: "Configuración › Contrato de alquiler",
      estado: "cargado",
      afecta:
        "Cuánta plata da el canon: Rosario y Matba no publican el mismo precio",
      donde: "/configuracion",
    },
    {
      nombre: "Superficie ganadera vigente",
      valor: `${ganaderas.toLocaleString("es-AR")} ha de ${campos
        .reduce((a, c) => a + (c.hectareas ?? 0), 0)
        .toLocaleString("es-AR")} propias`,
      origen: "Configuración › Uso de los campos",
      // Las fechas de alquiler de Don Pancho están puestas de memoria y
      // el dueño las va a confirmar: mientras tanto son supuesto, no dato.
      estado: usos.length > 0 ? "supuesto" : "falta",
      afecta:
        "El denominador de kg/ha, EV/ha y margen por hectárea. Las fechas de alquiler están a confirmar",
      donde: "/configuracion",
    },
    {
      nombre: "Receptividad por campo",
      valor: receptividad.evHa
        ? `${receptividad.evHa.toFixed(2)} EV/ha sobre ${receptividad.cubre} ha`
        : "sin cargar",
      origen: receptividad.evHa ? "Configuración › Receptividad" : "—",
      estado: receptividad.evHa ? "cargado" : "falta",
      afecta:
        "Si la carga animal se lee como porcentaje de uso, que con 1,6 EV/ha es el riesgo principal del rodeo",
      donde: "/configuracion",
    },
    {
      nombre: "Peso promedio y equivalente vaca por categoría",
      valor: "Escala de Cocimano (INTA)",
      origen: "Valores de referencia precargados",
      estado: "supuesto",
      afecta: "Kilos de inventario, producción por hectárea y carga animal",
      donde: "/configuracion",
    },
    {
      nombre: "Tasación de la tierra",
      valor:
        sinTasacion.length > 0
          ? `Falta en ${sinTasacion.length} campo${sinTasacion.length === 1 ? "" : "s"}`
          : `Al ${tasacionMasVieja ?? "sin fecha"}`,
      origen: "Configuración › Campos",
      estado: sinTasacion.length > 0 ? "falta" : "cargado",
      afecta: "El capital contra el que se mide todo retorno",
      donde: "/configuracion",
    },
    {
      nombre: "Capital de apertura del ejercicio corriente",
      valor:
        corriente?.valorCampoInicial && corriente?.haciendaInicial
          ? `USD ${(corriente.valorCampoInicial + corriente.haciendaInicial).toLocaleString("es-AR")}`
          : "incompleto",
      origen: "Configuración › Capital de apertura",
      estado:
        corriente?.valorCampoInicial && corriente?.haciendaInicial
          ? "cargado"
          : "falta",
      afecta:
        "El retorno del ejercicio y la separación entre tierra y ganadería",
      donde: "/configuracion",
    },
    {
      nombre: "Conteo de existencias",
      valor:
        conteos.length > 0
          ? `Último: ${conteos[0].fecha} · ${conteos[0].cabezas} cabezas`
          : "sin cargar",
      origen: "Hacienda › Existencias",
      estado: conteos.length > 0 ? "cargado" : "falta",
      afecta: "El stock, la producción y la reconciliación",
      donde: "/hacienda/existencias",
    },
    {
      nombre: "Plazo de pago de las ventas",
      valor: "30 días",
      origen: "Constante del sistema",
      estado: "supuesto",
      afecta: "Qué cobranza figura como vencida y el aging",
    },
    {
      nombre: "Gestación desde el tacto",
      valor: "6 meses",
      origen: "Constante del sistema",
      estado: "supuesto",
      afecta: "En qué trimestre caen los nacimientos proyectados",
    },
    {
      nombre: "Meses hasta peso de venta",
      valor: "Novillo 3 · Novillito 9 · Ternero 18",
      origen: "Valores de referencia",
      estado: "supuesto",
      afecta: "La producción comprometida por trimestre",
    },
    {
      nombre: "Nacimientos de la campaña",
      valor: "Fixture de parición",
      origen: "Dato inventado para completar la cadena reproductiva",
      estado: "supuesto",
      afecta: "Parición, y el corte de la fuga entre gestación y crianza",
    },
    {
      nombre: "Clasificación de liquidez por categoría",
      valor: "Vientres y toros estructurales; el resto realizable",
      origen: "Criterio del sistema",
      estado: "supuesto",
      afecta: "Qué parte del patrimonio figura como convertible",
    },
  ];
}
