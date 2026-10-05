import Link from "next/link";
import { RiArrowRightLine } from "@remixicon/react";

import { HistoriaCierres, type CierreParaGrafico } from "@/components/dashboard/historia-cierres";
import { traerContratos } from "@/lib/datos/alquiler";
import { traerCalendario } from "@/lib/datos/calendario";
import { traerCampos, traerParametros, traerPreciosReferencia } from "@/lib/datos/catalogos";
import { serieDeRetornos } from "@/lib/datos/cierre";
import { traerEjercicios } from "@/lib/datos/ejercicios";
import { traerStockHoy } from "@/lib/datos/hacienda";
import { traerCobranzas } from "@/lib/datos/operaciones";
import { traerEvolucionPatrimonial, traerLiquidez } from "@/lib/datos/patrimonio";
import { formatDate, formatHead, formatPercent, formatUSD } from "@/lib/format";
import { parametroDe } from "@/lib/parametros-categoria";

export const dynamic = "force-dynamic";

const DIA = 86_400_000;
const numero = (valor: number | null) => valor === null ? "—" : formatUSD(valor);
const diasEntre = (desde: string, hasta: string) => Math.floor(
  (new Date(`${hasta}T12:00:00`).getTime() - new Date(`${desde}T12:00:00`).getTime()) / DIA,
);

function Enlace({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-caption text-accent-text inline-flex items-center gap-1 font-medium hover:underline">
      {children}<RiArrowRightLine size={14} aria-hidden />
    </Link>
  );
}

function Metrica({
  titulo,
  valor,
  detalle,
  href,
  tono = "neutral",
}: {
  titulo: string;
  valor: string;
  detalle: string;
  href: string;
  /** Color de la serie que mide: el mismo punto que la leyenda de los gráficos. */
  tono?: "neutral" | "liquidez" | "cobros";
}) {
  const color = tono === "liquidez" ? "bg-serie-liquidez" : tono === "cobros" ? "bg-serie-cobros" : "bg-border-strong";
  return (
    <article className="border-border bg-background flex min-h-44 flex-col rounded-lg border p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-label text-text-muted uppercase">{titulo}</h2>
        <span className={`size-2.5 shrink-0 rounded-full ${color}`} aria-hidden />
      </div>
      <p data-numeric className="text-metric text-text-primary mt-4 font-semibold">{valor}</p>
      <p className="text-caption text-text-secondary mt-3 flex-1">{detalle}</p>
      <div className="mt-4"><Enlace href={href}>Ver detalle</Enlace></div>
    </article>
  );
}

type Aviso = { titulo: string; detalle: string; href: string };

export default async function DashboardInversorPage() {
  const hoy = new Date().toISOString().slice(0, 10);
  const [
    campos,
    stock,
    precios,
    parametros,
    saldos,
    cobranzas,
    retornos,
    ejercicios,
    contratos,
    calendario,
  ] = await Promise.all([
    traerCampos(),
    traerStockHoy(),
    traerPreciosReferencia(),
    traerParametros(),
    traerLiquidez(),
    traerCobranzas(null),
    serieDeRetornos(),
    traerEjercicios(),
    traerContratos(),
    traerCalendario(),
  ]);

  const camposSinValuar = campos.filter((c) => c.hectareas === null || c.valorPorHectarea === null);
  const valorCampos = camposSinValuar.length === 0 && campos.length > 0
    ? campos.reduce((total, c) => total + (c.hectareas ?? 0) * (c.valorPorHectarea ?? 0), 0)
    : null;
  const sinPrecio = stock.filas.filter((f) => f.hoy > 0 && !precios.some((p) => p.categoria === f.categoria));
  const valorHacienda = stock.fechaConteo && sinPrecio.length === 0
    ? stock.filas.reduce((total, f) => {
      const precio = precios.find((p) => p.categoria === f.categoria)?.usdPorKg ?? 0;
      const peso = f.pesoPromedio || parametroDe(f.categoria, parametros).pesoKg;
      return total + Math.max(f.hoy, 0) * peso * precio;
    }, 0)
    : null;
  const activosProductivos = valorCampos !== null && valorHacienda !== null
    ? valorCampos + valorHacienda
    : null;
  const fechaTasacion = campos.map((c) => c.tasadoAl).filter((f): f is string => Boolean(f)).sort()[0] ?? null;

  const liquidez = saldos.length ? saldos.reduce((total, s) => total + s.usd, 0) : null;
  const fechaSaldo = saldos.map((s) => s.fecha).sort()[0] ?? null;
  const saldoViejo = fechaSaldo !== null && diasEntre(fechaSaldo, hoy) > 30;

  // Cobranzas aplica una regla operativa que presume algunas cuotas cobradas.
  // Esta vista no las trata como efectivo confirmado.
  const conPapel = cobranzas.filter((c) => c.estado !== "sin_papel");
  const sinConfirmar = conPapel.reduce(
    (total, c) => total + Math.max(c.total - (c.cobrado - c.asumido), 0), 0,
  );
  const presumido = conPapel.reduce((total, c) => total + c.asumido, 0);
  const sinPapel = cobranzas.filter((c) => c.estado === "sin_papel").length;
  const proximaVenta = calendario
    .filter((e) => e.origen === "cuota" && e.fecha >= hoy && e.estado === "por_vencer")
    .sort((a, b) => a.fecha.localeCompare(b.fecha))[0];

  const cierreMasReciente = ejercicios
    .filter((e) => e.cerradoAl !== null)
    .sort((a, b) => b.hasta.localeCompare(a.hasta))[0];
  const ultimoRetorno = cierreMasReciente
    ? retornos.find((r) => r.ejercicio === cierreMasReciente.etiqueta)
    : null;

  const evolucion = await traerEvolucionPatrimonial({
    campos: valorCampos ?? 0,
    hacienda: valorHacienda,
  });
  const cierres: CierreParaGrafico[] = evolucion
    .filter((p) => p.etiqueta !== "Hoy")
    .map((p) => ({
      etiqueta: p.etiqueta,
      fecha: ejercicios.find((e) => e.etiqueta === p.etiqueta)?.hasta ?? p.fecha,
      campos: p.campos,
      hacienda: p.hacienda,
    }));
  const ultimoCierre = cierres.at(-1);
  const cambioCampos = ultimoCierre && valorCampos !== null ? valorCampos - ultimoCierre.campos : null;
  const cambioHacienda = ultimoCierre && valorHacienda !== null ? valorHacienda - ultimoCierre.hacienda : null;

  const mesSiguiente = new Date(`${hoy.slice(0, 7)}-01T12:00:00`);
  mesSiguiente.setMonth(mesSiguiente.getMonth() + 1);
  const alquilerPrevisto = Array.from({ length: 12 }, (_, i) => {
    const fecha = new Date(mesSiguiente);
    fecha.setMonth(fecha.getMonth() + i);
    const mes = fecha.toISOString().slice(0, 7);
    const contrato = contratos.find((c) =>
      c.mesesDeCobro.includes(fecha.getMonth() + 1) &&
      c.vigenciaDesde <= `${mes}-31` &&
      (c.vigenciaHasta === null || c.vigenciaHasta >= `${mes}-01`),
    );
    return contrato ? { mes, contrato } : null;
  }).find((v) => v !== null);

  const avisos: Aviso[] = [];
  if (stock.fechaConteo === null) avisos.push({ titulo: "Falta un conteo de ganado", detalle: "No se puede valorar el rodeo actual.", href: "/hacienda/stock" });
  if (sinPrecio.length > 0) avisos.push({ titulo: "Faltan precios de referencia", detalle: `${sinPrecio.length} categorías con animales no tienen precio.`, href: "/hacienda/stock" });
  if (camposSinValuar.length > 0) avisos.push({ titulo: "Faltan datos de valuación del campo", detalle: `${camposSinValuar.length} campo(s) sin superficie o valor por hectárea.`, href: "/campos" });
  if (liquidez === null) avisos.push({ titulo: "Falta caja y bancos", detalle: "No hay saldos informados para conocer el dinero disponible.", href: "/dashboard" });
  else if (saldoViejo) avisos.push({ titulo: "Saldo de caja desactualizado", detalle: `El más antiguo de los saldos usados es del ${formatDate(fechaSaldo!)}.`, href: "/dashboard" });
  if (presumido > 0) avisos.push({ titulo: "Cobros presumidos sin confirmar", detalle: `${formatUSD(presumido)} figuran cobrados por plazo, sin fecha efectiva cargada.`, href: "/operaciones/cobranzas" });
  if (sinPapel > 0) avisos.push({ titulo: "Ventas sin condición de cobro", detalle: `${sinPapel} venta(s) sin liquidación vinculada.`, href: "/operaciones/ventas" });

  return (
    <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-5 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-1">
        <div>
          <p className="text-label text-accent-text uppercase">Panel del inversor</p>
          <h1 className="text-display text-text-primary mt-2 font-semibold">Situación de la inversión</h1>
          <p className="text-body-sm text-text-secondary mt-1">Al {formatDate(hoy)} · importes en USD</p>
        </div>
        <Enlace href="/dashboard">Volver al dashboard actual</Enlace>
      </div>

      <section className="bg-accent-deep text-on-dark relative overflow-hidden rounded-lg px-6 py-7 sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -top-20 right-[-5%] size-72 rounded-full border border-on-dark-line" aria-hidden />
        <div className="pointer-events-none absolute -top-8 right-[3%] size-48 rounded-full border border-on-dark-line" aria-hidden />
        <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)] lg:items-end">
          <div>
            <p className="text-label text-accent-soft uppercase">Activos productivos valuados</p>
            <p data-numeric className="text-metric-xl mt-3 font-semibold">{numero(activosProductivos)}</p>
            <p className="text-body-sm text-on-dark-muted mt-3 max-w-xl">Campos y hacienda a valores informados hoy. Caja y cuotas pendientes se muestran aparte para evitar contar dos veces el mismo dinero.</p>
            <div className="mt-5"><Link href="/campos" className="text-body-sm text-accent-soft inline-flex items-center gap-1 font-medium hover:underline">Explorar campos <RiArrowRightLine size={16} aria-hidden /></Link></div>
          </div>
          <div className="border-on-dark-line bg-on-dark-fill rounded-md border p-4">
            <p className="text-label text-on-dark-muted uppercase">Composición actual</p>
            {valorCampos !== null && valorHacienda !== null && activosProductivos !== null && activosProductivos > 0 ? (
              <>
                <div className="bg-on-dark-fill mt-4 flex h-3 overflow-hidden rounded-xs" role="img" aria-label={`Campos ${formatUSD(valorCampos)}, hacienda ${formatUSD(valorHacienda)}`}>
                  <div className="bg-serie-campos-on-dark" style={{ width: `${(valorCampos / activosProductivos) * 100}%` }} />
                  <div className="bg-serie-hacienda-on-dark" style={{ width: `${(valorHacienda / activosProductivos) * 100}%` }} />
                </div>
                <div className="text-body-sm mt-4 grid grid-cols-2 gap-4">
                  <div><span className="flex items-center gap-2 text-on-dark-muted"><span className="bg-serie-campos-on-dark size-2 rounded-full" />Campos</span><strong data-numeric className="mt-1 block tabular-nums">{formatUSD(valorCampos)}</strong></div>
                  <div><span className="flex items-center gap-2 text-on-dark-muted"><span className="bg-serie-hacienda-on-dark size-2 rounded-full" />Hacienda</span><strong data-numeric className="mt-1 block tabular-nums">{formatUSD(valorHacienda)}</strong></div>
                </div>
              </>
            ) : <p className="text-body-sm text-on-dark-muted mt-4">Falta una tasación, un conteo o precios para completar esta posición.</p>}
          </div>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-3">
        <Metrica
          titulo="Caja y bancos informados"
          valor={numero(liquidez)}
          detalle={fechaSaldo ? `Saldo más antiguo usado: ${formatDate(fechaSaldo)}${saldoViejo ? " · revisar vigencia" : ""}` : "Todavía no se cargaron saldos."}
          href="/dashboard"
          tono="liquidez"
        />
        <Metrica
          titulo="Cuotas sin cobro confirmado"
          valor={formatUSD(sinConfirmar)}
          detalle="Cuotas futuras o presumidas por plazo. Todavía no equivalen a caja confirmada."
          href="/operaciones/cobranzas"
          tono="cobros"
        />
        <Metrica
          titulo="Retorno del último cierre"
          valor={ultimoRetorno ? formatPercent(ultimoRetorno.retorno) : "—"}
          detalle={ultimoRetorno ? `Ejercicio ${ultimoRetorno.ejercicio} · resultado de un período cerrado.` : "Aún no hay un ejercicio cerrado con retorno calculado."}
          href="/ejercicios"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(310px,1fr)]">
        <section className="border-border bg-background overflow-hidden rounded-lg border">
          <div className="border-border flex flex-wrap items-start justify-between gap-2 border-b px-5 py-4">
            <div>
              <p className="text-label text-accent-text uppercase">Historia de la inversión</p>
              <h2 className="text-h2 text-text-primary mt-1 font-semibold">Activos productivos al cierre</h2>
              <p className="text-caption text-text-secondary mt-0.5">Campos y hacienda. La línea indica la suma; cada barra muestra su composición.</p>
            </div>
            <Enlace href="/ejercicios">Ver ejercicios</Enlace>
          </div>
          <div className="px-3 py-4 sm:px-5"><HistoriaCierres cierres={cierres} /></div>
        </section>

        <section className="border-border bg-background rounded-lg border p-5">
          <h2 className="text-h3 text-text-primary font-semibold">Desde el último cierre</h2>
          {ultimoCierre ? (
            <>
              <p className="text-caption text-text-secondary mt-1">Comparación entre {ultimoCierre.etiqueta} y hoy. Son cambios de cada activo, no un resultado neto.</p>
              <div className="border-border mt-5 divide-y border-y">
                <div className="flex justify-between gap-4 py-3 text-body-sm"><span>Campos</span><strong data-numeric>{cambioCampos === null ? "—" : formatUSD(cambioCampos, { signed: true })}</strong></div>
                <div className="flex justify-between gap-4 py-3 text-body-sm"><span>Hacienda</span><strong data-numeric>{cambioHacienda === null ? "—" : formatUSD(cambioHacienda, { signed: true })}</strong></div>
                <div className="flex justify-between gap-4 py-3 text-body-sm"><span>Cuotas sin confirmar hoy</span><strong data-numeric>{formatUSD(sinConfirmar)}</strong></div>
                <div className="flex justify-between gap-4 py-3 text-body-sm"><span>Caja informada hoy</span><strong data-numeric>{numero(liquidez)}</strong></div>
              </div>
              <p className="text-caption text-text-secondary mt-3">
                La baja de hacienda puede reflejar ventas. Faltan posiciones comparables de cuotas y caja al cierre anterior para calcular cuánto cambió el patrimonio total.
              </p>
            </>
          ) : (
            <p className="text-body-sm text-text-secondary mt-5">Cuando haya un cierre con valuación, se podrá explicar qué cambió hasta hoy.</p>
          )}
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="border-border bg-background rounded-lg border p-5">
          <div className="flex items-center justify-between gap-3"><h2 className="text-h3 text-text-primary font-semibold">Qué viene</h2><Enlace href="/calendario">Ver calendario</Enlace></div>
          <div className="mt-4 space-y-3">
            {proximaVenta ? (
              <Link href={proximaVenta.href ?? "/operaciones/cobranzas"} className="border-border hover:bg-surface block rounded-md border px-3 py-3">
                <p className="text-caption text-text-muted">Próxima cuota de venta · {formatDate(proximaVenta.fecha)}</p>
                <p className="text-body-sm text-text-primary mt-1 font-medium">{proximaVenta.titulo}</p>
                <p className="text-caption text-text-secondary mt-1">Prevista, todavía no cobrada.</p>
              </Link>
            ) : <p className="text-body-sm text-text-secondary">No hay cuotas futuras registradas.</p>}
            {alquilerPrevisto ? (
              <Link href="/campos" className="border-border hover:bg-surface block rounded-md border px-3 py-3">
                <p className="text-caption text-text-muted">Alquiler · mes previsto {alquilerPrevisto.mes.slice(5, 7)}/{alquilerPrevisto.mes.slice(0, 4)}</p>
                <p className="text-body-sm text-text-primary mt-1 font-medium">{alquilerPrevisto.contrato.campo} · {formatHead(alquilerPrevisto.contrato.kgPorAnio)} kg de {alquilerPrevisto.contrato.cultivo} por año</p>
                <p className="text-caption text-text-secondary mt-1">El contrato no distribuye los kilos por cuota ni fija su valor en USD.</p>
              </Link>
            ) : <p className="text-body-sm text-text-secondary">No hay un mes de alquiler próximo registrado.</p>}
          </div>
        </section>

        <section className="border-border bg-background rounded-lg border p-5">
          <h2 className="text-h3 text-text-primary font-semibold">Requiere atención</h2>
          <p className="text-caption text-text-secondary mt-1">Lo que más afecta la confianza en la foto de hoy.</p>
          {avisos.length ? (
            <ul className="border-border mt-4 divide-y border-t">
              {avisos.slice(0, 3).map((a) => (
                <li key={a.titulo} className="flex items-start justify-between gap-3 py-3">
                  <div><p className="text-body-sm text-text-primary font-medium">{a.titulo}</p><p className="text-caption text-text-secondary mt-0.5">{a.detalle}</p></div>
                  <Enlace href={a.href}>Revisar</Enlace>
                </li>
              ))}
            </ul>
          ) : <p className="text-body-sm text-text-secondary mt-4">No hay datos faltantes detectados en esta vista.</p>}
        </section>
      </div>
      <p className="text-caption text-text-muted">Último conteo: {stock.fechaConteo ? formatDate(stock.fechaConteo) : "sin cargar"} · Tasación más antigua: {fechaTasacion ? formatDate(fechaTasacion) : "sin cargar"}. Los importes y fechas se toman de los registros actuales.</p>
    </div>
  );
}
