import { aFechaISO, aNumero, type FilaCSV } from "@/lib/importacion/csv";

/**
 * Las plantillas del hub de importación.
 *
 * Una sola definición por tipo de planilla, y todo lo demás sale de acá: el
 * archivo vacío que se descarga, los encabezados que se esperan al subir, la
 * validación de la vista previa y la del servidor.
 *
 * Que la plantilla se descargue desde el sistema no es un adorno. Si el
 * Administrador baja el formato correcto, lo llena y lo vuelve a subir, el
 * mapeo de columnas funciona siempre. Si en cambio hay que adaptarse a la
 * planilla que él ya usa, se arreglan importaciones para siempre.
 */

export type TipoImportacion =
  | "ventas"
  | "compras"
  | "gastos"
  | "movimientos"
  | "prenez"
  | "destete"
  | "existencias";

export type Catalogo = "categorias" | "potreros" | "rubros";

export type ColumnaPlantilla = {
  /** Encabezado exacto en el CSV. Es también la clave de la fila. */
  header: string;
  tipo: "texto" | "numero" | "entero" | "fecha" | "catalogo" | "opcion";
  /** De qué lista tiene que salir el valor, para `catalogo`. */
  catalogo?: Catalogo;
  opciones?: string[];
  opcional?: boolean;
  ejemplo: string;
  ayuda?: string;
};

export type Plantilla = {
  tipo: TipoImportacion;
  titulo: string;
  /** Qué se sube acá, en una línea. */
  descripcion: string;
  archivo: string;
  columnas: ColumnaPlantilla[];
};

export const PLANTILLAS: Plantilla[] = [
  {
    tipo: "ventas",
    titulo: "Ventas",
    descripcion: "Una fila por venta: categoría, cabezas, kilos y precio.",
    archivo: "plantilla-ventas.csv",
    columnas: [
      { header: "fecha", tipo: "fecha", ejemplo: "16/08/2026" },
      {
        header: "categoria",
        tipo: "catalogo",
        catalogo: "categorias",
        ejemplo: "Novillo",
        ayuda: "Tiene que ser una de las categorías de hacienda (Ajustes).",
      },
      { header: "cabezas", tipo: "entero", ejemplo: "42" },
      {
        header: "kilos",
        tipo: "numero",
        ejemplo: "17640",
        ayuda: "Kilos totales de la tropa, no promedio por cabeza.",
      },
      { header: "precio_por_kg", tipo: "numero", ejemplo: "2,18" },
      {
        header: "comprador",
        tipo: "texto",
        opcional: true,
        ejemplo: "Frigorífico Rioplatense",
      },
      {
        header: "comision",
        tipo: "numero",
        opcional: true,
        ejemplo: "0",
        ayuda:
          "Todo lo que descuenta el consignatario: comisión + compensación de gastos de administración + recepción y aparte. No solo la comisión.",
      },
      {
        header: "iva",
        tipo: "numero",
        opcional: true,
        ejemplo: "0",
        ayuda: "El IVA de la liquidación, aparte. No sumarlo al precio.",
      },
      {
        header: "comprobante",
        tipo: "texto",
        opcional: true,
        ejemplo: "0005-00046688",
        ayuda:
          "Número de la liquidación, como figura en el papel. Sin esto una fila no se puede verificar contra el comprobante.",
      },
    ],
  },
  {
    tipo: "compras",
    titulo: "Compras",
    descripcion: "Una fila por compra de hacienda.",
    archivo: "plantilla-compras.csv",
    columnas: [
      { header: "fecha", tipo: "fecha", ejemplo: "12/08/2026" },
      {
        header: "categoria",
        tipo: "catalogo",
        catalogo: "categorias",
        ejemplo: "Vaquillona",
      },
      { header: "cabezas", tipo: "entero", ejemplo: "18" },
      { header: "kilos", tipo: "numero", ejemplo: "5735" },
      { header: "precio_por_kg", tipo: "numero", ejemplo: "2,26" },
      {
        header: "vendedor",
        tipo: "texto",
        opcional: true,
        ejemplo: "Cabaña El Ombú",
      },
      {
        header: "iva",
        tipo: "numero",
        opcional: true,
        ejemplo: "0",
        ayuda: "El IVA del comprobante, aparte. No sumarlo al precio.",
      },
      {
        header: "comprobante",
        tipo: "texto",
        opcional: true,
        ejemplo: "0005-00046688",
        ayuda: "Número del comprobante, como figura en el papel.",
      },
    ],
  },
  {
    tipo: "gastos",
    titulo: "Gastos",
    descripcion: "Una fila por gasto, con su rubro y si es fijo o variable.",
    archivo: "plantilla-gastos.csv",
    columnas: [
      { header: "fecha", tipo: "fecha", ejemplo: "02/08/2026" },
      {
        header: "rubro",
        tipo: "catalogo",
        catalogo: "rubros",
        ejemplo: "Personal",
        ayuda: "Tiene que ser uno de los rubros de gasto que ya existen.",
      },
      { header: "descripcion", tipo: "texto", ejemplo: "Sueldos agosto" },
      { header: "monto", tipo: "numero", ejemplo: "6400" },
      {
        header: "tipo",
        tipo: "opcion",
        opciones: ["fijo", "variable"],
        opcional: true,
        ejemplo: "fijo",
        ayuda: "Vacío hereda lo que diga el rubro, que es lo normal.",
      },
      {
        header: "comprobante",
        tipo: "texto",
        opcional: true,
        ejemplo: "A-0001-00001234",
        ayuda: "Número de factura. Es lo que separa un gasto real de un presupuesto.",
      },
    ],
  },
  {
    tipo: "movimientos",
    titulo: "Movimientos de hacienda",
    descripcion:
      "Nacimientos, muertes, traslados y ajustes. Compras y ventas entran por su propia planilla.",
    archivo: "plantilla-movimientos.csv",
    columnas: [
      { header: "fecha", tipo: "fecha", ejemplo: "19/08/2026" },
      {
        header: "tipo",
        tipo: "opcion",
        opciones: ["nacimiento", "muerte", "traslado", "ajuste"],
        ejemplo: "nacimiento",
      },
      {
        header: "categoria",
        tipo: "catalogo",
        catalogo: "categorias",
        ejemplo: "Ternero",
      },
      {
        header: "cantidad",
        tipo: "entero",
        ejemplo: "23",
        ayuda: "Siempre positiva: el signo lo pone el tipo de movimiento.",
      },
      {
        header: "potrero_origen",
        tipo: "catalogo",
        catalogo: "potreros",
        opcional: true,
        ejemplo: "El Bajo",
        ayuda: "Obligatorio en traslado y en muerte.",
      },
      {
        header: "potrero_destino",
        tipo: "catalogo",
        catalogo: "potreros",
        opcional: true,
        ejemplo: "La Loma",
        ayuda: "Obligatorio en traslado y en nacimiento.",
      },
      { header: "nota", tipo: "texto", opcional: true, ejemplo: "" },
    ],
  },
  {
    // El conteo es lo que desbloquea medir producción hacia atrás: sin una
    // existencia de apertura, "kilos producidos" es una estimación, y una
    // estimación arrastrada cinco años es un número inventado con historia.
    tipo: "existencias",
    titulo: "Existencias (conteo)",
    descripcion:
      "Cabezas por categoría a una fecha. El de apertura es el que habilita medir producción.",
    archivo: "plantilla-existencias.csv",
    columnas: [
      { header: "fecha", tipo: "fecha", ejemplo: "30/06/2026" },
      {
        header: "categoria",
        tipo: "catalogo",
        catalogo: "categorias",
        ejemplo: "Vaca de cría",
      },
      { header: "cabezas", tipo: "entero", ejemplo: "612" },
      {
        header: "peso_promedio",
        tipo: "numero",
        opcional: true,
        ejemplo: "431,2",
        ayuda: "Si falta, se usa el peso de la categoría.",
      },
      {
        header: "potrero",
        tipo: "catalogo",
        catalogo: "potreros",
        opcional: true,
        ejemplo: "Costa del Arroyo",
      },
      {
        header: "tipo",
        tipo: "opcion",
        opciones: ["apertura", "conteo", "cierre"],
        opcional: true,
        ejemplo: "conteo",
        ayuda: "Vacío se toma como conteo.",
      },
    ],
  },
  {
    tipo: "prenez",
    titulo: "Tacto",
    descripcion: "Resultado del tacto por lote.",
    archivo: "plantilla-tacto.csv",
    columnas: [
      { header: "fecha", tipo: "fecha", ejemplo: "14/07/2026" },
      { header: "lote", tipo: "texto", ejemplo: "Vacas CUT 1" },
      { header: "diagnosticadas", tipo: "entero", ejemplo: "312" },
      { header: "prenadas", tipo: "entero", ejemplo: "281" },
    ],
  },
  {
    tipo: "destete",
    titulo: "Destete",
    descripcion: "Terneros destetados y su peso promedio.",
    archivo: "plantilla-destete.csv",
    columnas: [
      { header: "fecha", tipo: "fecha", ejemplo: "03/03/2026" },
      { header: "terneros", tipo: "entero", ejemplo: "268" },
      {
        header: "peso_promedio",
        tipo: "numero",
        opcional: true,
        ejemplo: "178,5",
      },
    ],
  },
];

export function plantillaDe(tipo: TipoImportacion): Plantilla {
  const p = PLANTILLAS.find((x) => x.tipo === tipo);
  if (!p) throw new Error(`Plantilla desconocida: ${tipo}`);
  return p;
}

/** Los nombres válidos de cada catálogo, tal como están cargados hoy. */
export type Catalogos = Record<Catalogo, string[]>;

export type FilaValidada = {
  /** Número de fila en el archivo, contando el encabezado. Para señalar dónde. */
  linea: number;
  valores: FilaCSV;
  /** Vacío = la fila entra. */
  errores: string[];
};

/** Compara sin acentos ni mayúsculas: "vaquillona" encuentra "Vaquillona". */
export function normalizar(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
}

function buscarEnCatalogo(valor: string, opciones: string[]): string | null {
  const objetivo = normalizar(valor);
  return opciones.find((o) => normalizar(o) === objetivo) ?? null;
}

/**
 * Valida el archivo entero y devuelve fila por fila qué está mal.
 *
 * No corta en el primer error: el Administrador tiene que ver de una todas las
 * filas problemáticas, no arreglar una, volver a subir y encontrar la
 * siguiente.
 */
export function validarFilas(
  plantilla: Plantilla,
  filas: FilaCSV[],
  catalogos: Catalogos,
): FilaValidada[] {
  return filas.map((fila, i) => {
    const errores: string[] = [];
    const valores: FilaCSV = {};

    for (const col of plantilla.columnas) {
      const bruto = (fila[col.header] ?? "").trim();

      if (bruto === "") {
        if (!col.opcional) errores.push(`Falta ${col.header}.`);
        valores[col.header] = "";
        continue;
      }

      switch (col.tipo) {
        case "fecha": {
          const iso = aFechaISO(bruto);
          if (!iso) errores.push(`${col.header}: "${bruto}" no es una fecha.`);
          valores[col.header] = iso;
          break;
        }
        case "numero":
        case "entero": {
          const n = aNumero(bruto);
          if (!Number.isFinite(n)) {
            errores.push(`${col.header}: "${bruto}" no es un número.`);
          } else if (col.tipo === "entero" && !Number.isInteger(n)) {
            errores.push(`${col.header}: ${bruto} tiene decimales.`);
          } else if (n < 0) {
            errores.push(`${col.header}: no puede ser negativo.`);
          }
          valores[col.header] = String(n);
          break;
        }
        case "catalogo": {
          const opciones = catalogos[col.catalogo!] ?? [];
          const encontrado = buscarEnCatalogo(bruto, opciones);
          if (!encontrado) {
            errores.push(
              `${col.header}: "${bruto}" no existe. Corregí el archivo con uno de los valores que ya existen.`,
            );
          }
          valores[col.header] = encontrado ?? bruto;
          break;
        }
        case "opcion": {
          const encontrado = buscarEnCatalogo(bruto, col.opciones ?? []);
          if (!encontrado) {
            errores.push(
              `${col.header}: "${bruto}" no es válido. Opciones: ${(col.opciones ?? []).join(", ")}.`,
            );
          }
          valores[col.header] = encontrado ?? bruto;
          break;
        }
        default:
          valores[col.header] = bruto;
      }
    }

    // Reglas que miran la fila completa, no una celda suelta.
    if (plantilla.tipo === "movimientos") {
      const tipo = valores["tipo"];
      if (tipo === "traslado") {
        if (!valores["potrero_origen"] || !valores["potrero_destino"]) {
          errores.push("Un traslado necesita potrero de origen y de destino.");
        }
      }
      if (tipo === "nacimiento" && !valores["potrero_destino"]) {
        errores.push("Un nacimiento necesita potrero de destino.");
      }
      if (tipo === "muerte" && !valores["potrero_origen"]) {
        errores.push("Una muerte necesita potrero de origen.");
      }
    }

    if (plantilla.tipo === "prenez") {
      const diag = Number(valores["diagnosticadas"]);
      const pren = Number(valores["prenadas"]);
      if (Number.isFinite(diag) && Number.isFinite(pren) && pren > diag) {
        errores.push("Hay más preñadas que diagnosticadas.");
      }
    }

    return { linea: i + 2, valores, errores };
  });
}

/** El CSV vacío que se descarga: encabezados y una fila de ejemplo. */
export function csvDePlantilla(plantilla: Plantilla): {
  encabezados: string[];
  ejemplo: string[];
} {
  return {
    encabezados: plantilla.columnas.map((c) => c.header),
    ejemplo: plantilla.columnas.map((c) => c.ejemplo),
  };
}
