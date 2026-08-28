import { crearClienteServidor } from "@/lib/supabase/servidor";
import { calcularCierre } from "./cierre";
import {
  traerCampos,
  traerCategorias,
  traerParametros,
  traerParametrosSistema,
  traerPreciosReferencia,
  traerReceptividades,
  traerUsos,
} from "./catalogos";
import { traerConteos } from "./existencias";
import type { Ejercicio } from "./ejercicios";
import {
  traerCobranzas,
  traerCompras,
  traerGastos,
  traerVentas,
} from "./operaciones";
import { traerCobros, traerContratos, rentaDelPeriodo } from "./alquiler";
import { traerDestete, traerPrenez, traerStock } from "./hacienda";
import { kilosDeStock } from "@/lib/agronomia";
import { parametroDe } from "@/lib/parametros-categoria";
import { superficieDelPeriodo, receptividadVigente } from "@/lib/superficie";

/**
 * Todo lo que el dashboard necesita, leído de la base y en una sola pasada.
 *
 * Antes esta pantalla mezclaba: el rodeo salía de Supabase y el resultado, la
 * exposición y la serie de hacienda salían de `lib/fixtures.ts`. Eso hacía algo
 * peor que mostrar datos viejos —- mostraba una pantalla donde algunos números
 * respondían a lo cargado y otros no, sin ninguna marca que los distinguiera.
 *
 * La regla de este módulo: si el dato no está, se devuelve null o vacío. La
 * pantalla dice qué falta. Nunca se rellena con un supuesto.
 */

export type PrecioRealizado = {
  categoria: string;
  usdPorKg: number;
  kilos: number;
  cabezas: number;
  total: number;
};

export type GastoPorRubro = { rubro: string; monto: number };

export type Exposicion = {
  cobranzaVencida: number;
  diasVencida: number;
  compradorPrincipal: string | null;
  ventasDelPrincipal: number;
  operacionesDelPrincipal: number;
  operacionesTotales: number;
};

export async function traerPanel(ejercicio: Ejercicio | null) {
  const rango = ejercicio
    ? { desde: ejercicio.desde, hasta: ejercicio.hasta }
    : null;

  const [
    stock,
    parametros,
    precios,
    sistema,
    usos,
    receptividades,
    campos,
    categorias,
    ventas,
    compras,
    gastos,
    cobranzas,
    cobros,
    contratos,
    prenez,
    destete,
    conteos,
  ] = await Promise.all([
    traerStock(),
    traerParametros(),
    traerPreciosReferencia(),
    traerParametrosSistema(),
    traerUsos(),
    traerReceptividades(),
    traerCampos(),
    traerCategorias(),
    traerVentas(rango),
    traerCompras(rango),
    traerGastos(rango),
    traerCobranzas(rango),
    traerCobros(),
    traerContratos(),
    traerPrenez(rango),
    traerDestete(rango),
    traerConteos(),
  ]);

  const cierre = ejercicio ? await calcularCierre(ejercicio) : null;

  const desde = ejercicio?.desde ?? "2020-07-01";
  const hasta = ejercicio?.hasta ?? new Date().toISOString().slice(0, 10);

  const superficie = superficieDelPeriodo(usos, desde, hasta, campos);
  const receptividad = receptividadVigente(usos, receptividades);
  const renta = rentaDelPeriodo(cobros, contratos, desde, hasta);

  /* --------------------------------------------- precio realizado por categoría */

  // Sale de las ventas del ejercicio: es lo que efectivamente se cobró por
  // kilo, no una lista de precios. Con cero ventas, la lista queda vacía y el
  // panel lo dice.
  const porCategoria = new Map<string, PrecioRealizado>();
  for (const v of ventas) {
    const previo = porCategoria.get(v.categoria) ?? {
      categoria: v.categoria,
      usdPorKg: 0,
      kilos: 0,
      cabezas: 0,
      total: 0,
    };
    previo.kilos += v.kilos;
    previo.cabezas += v.cabezas;
    previo.total += v.total;
    porCategoria.set(v.categoria, previo);
  }
  const precioRealizado = [...porCategoria.values()]
    .map((p) => ({ ...p, usdPorKg: p.kilos > 0 ? p.total / p.kilos : 0 }))
    .sort((a, b) => b.usdPorKg - a.usdPorKg);

  /* ------------------------------------------------------------ gasto por rubro */

  const porRubro = new Map<string, number>();
  for (const g of gastos) {
    if (g.naturaleza === "retiro") continue;
    porRubro.set(g.categoria, (porRubro.get(g.categoria) ?? 0) + g.monto);
  }
  const gastoPorRubro: GastoPorRubro[] = [...porRubro.entries()]
    .map(([rubro, monto]) => ({ rubro, monto }))
    .sort((a, b) => b.monto - a.monto);

  /* ---------------------------------------------------------------- exposición */

  const abiertas = cobranzas.filter((c) => c.total - c.cobrado > 0);
  const porComprador = new Map<
    string,
    { total: number; operaciones: number }
  >();
  for (const v of ventas) {
    const previo = porComprador.get(v.comprador) ?? {
      total: 0,
      operaciones: 0,
    };
    porComprador.set(v.comprador, {
      total: previo.total + v.total,
      operaciones: previo.operaciones + 1,
    });
  }
  const principal = [...porComprador.entries()].sort(
    (a, b) => b[1].total - a[1].total,
  )[0];

  const exposicion: Exposicion = {
    cobranzaVencida: abiertas
      .filter((c) => c.diasVencida > 0)
      .reduce((a, c) => a + (c.total - c.cobrado), 0),
    diasVencida: abiertas.reduce((a, c) => Math.max(a, c.diasVencida), 0),
    compradorPrincipal: principal?.[0] ?? null,
    ventasDelPrincipal: principal?.[1].total ?? 0,
    operacionesDelPrincipal: principal?.[1].operaciones ?? 0,
    operacionesTotales: ventas.length,
  };

  /* ------------------------------------------- serie de hacienda por conteo */

  // Cada conteo valuado a precios de referencia. No hay interpolación: si hubo
  // dos conteos en el año, la serie tiene dos puntos.
  const fechas = [...new Set(conteos.map((c) => c.fecha))].sort();
  const serieHacienda = fechas.map((fecha) => {
    const delDia = conteos.filter((c) => c.fecha === fecha);
    const valor = delDia.reduce((total, c) => {
      const precio = precios.find((p) => p.categoria === c.categoria)?.usdPorKg;
      if (!precio) return total;
      const peso =
        c.pesoPromedio || parametroDe(c.categoria, parametros).pesoKg;
      return total + c.cabezas * peso * precio;
    }, 0);

    const mes = fecha.slice(0, 7);
    const trimestre = `T${Math.floor(Number(fecha.slice(5, 7)) / 3.01) + 1}`;
    const anio = Number(fecha.slice(0, 4));
    const inicio = Number(fecha.slice(5, 7)) >= 7 ? anio : anio - 1;

    return {
      mes,
      trimestre,
      ejercicio: `${inicio}/${String(inicio + 1).slice(2)}`,
      hacienda: valor,
      cabezas: delDia.reduce((total, c) => total + c.cabezas, 0),
    };
  });

  /* ------------------------------------------------------------- nacimientos */

  // El eslabón entre el tacto y el destete sale de los movimientos, no de un
  // fixture: los nacimientos ya se cargan como movimiento.
  const supabase = await crearClienteServidor();
  let consultaNacimientos = supabase
    .from("movimientos_hacienda")
    .select("cantidad")
    .eq("tipo", "nacimiento")
    .is("deleted_at", null);

  if (rango) {
    consultaNacimientos = consultaNacimientos
      .gte("fecha", rango.desde)
      .lte("fecha", rango.hasta);
  }
  const { data: nacimientos } = await consultaNacimientos;
  const nacidos = (nacimientos ?? []).reduce(
    (a, m) => a + Number(m.cantidad),
    0,
  );

  /* ---------------------------------------------------------------- producción */

  const kilosVendidos = ventas.reduce((a, v) => a + v.kilos, 0);
  const kilosComprados = compras.reduce((a, c) => a + c.kilos, 0);

  // Kilos de inventario al abrir: del conteo de apertura si existe. Si no, la
  // producción queda en null y la pantalla lo dice.
  const anteriores = conteos.filter((c) => c.fecha < desde);
  const dentro = conteos.filter((c) => c.fecha >= desde && c.fecha <= hasta);
  const fechaApertura =
    dentro.find((c) => c.tipo === "apertura")?.fecha ??
    (anteriores.length > 0 ? anteriores[anteriores.length - 1].fecha : null);

  const inventarioInicial = fechaApertura
    ? kilosDeStock(
        conteos
          .filter((c) => c.fecha === fechaApertura)
          .map((c) => ({
            categoria: c.categoria,
            cabezas: c.cabezas,
            pesoPromedio: c.pesoPromedio ?? undefined,
          })),
        parametros,
      )
    : null;

  return {
    ejercicio,
    cierre,
    stock,
    parametros,
    precios,
    categorias,
    sistema,
    usos,
    campos,
    superficie,
    receptividad,
    renta,
    ventas,
    compras,
    gastos,
    cobranzas,
    prenez,
    destete,
    nacidos,
    precioRealizado,
    gastoPorRubro,
    exposicion,
    serieHacienda,
    kilosVendidos,
    kilosComprados,
    inventarioInicial,
    cabezasVendidas: ventas.reduce((a, v) => a + v.cabezas, 0),
    /** Qué le falta al ejercicio para que los números estén completos. */
    faltantes: cierre?.faltantes ?? ["ejercicio sin definir"],
  };
}

export type DatosPanel = Awaited<ReturnType<typeof traerPanel>>;
