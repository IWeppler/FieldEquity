import Link from "next/link";
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
} from "@remixicon/react";

import { Panel } from "@/components/dashboard/panel";
import { BotonImprimir } from "@/components/operaciones/detalle-acciones";
import { NuevoEvento, ResponderEvento } from "@/components/calendario/formularios";
import { InfoTip } from "@/components/primitives/info-tip";
import {
  ROTULO_TIPO,
  traerCalendario,
  type EstadoEvento,
  type EventoCalendario,
} from "@/lib/datos/calendario";
import { puedeEscribir, sesionActual } from "@/lib/supabase/servidor";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Qué pasó en el campo y cuándo, y qué falta saber.
 *
 * Mes, agenda y año comparten eventos y filtro. La grilla mensual conserva
 * el detalle del día; agenda los ordena cronológicamente y año permite ver
 * su distribución antes de entrar a un mes.
 */

export const dynamic = "force-dynamic";

const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

/** La semana arranca el lunes, como en cualquier almanaque de acá. */
const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const ESTADO: Record<EstadoEvento, { rotulo: string; clase: string }> = {
  registrado: { rotulo: "Registrado", clase: "bg-success text-success-foreground" },
  estimado: { rotulo: "Estimado", clase: "bg-surface text-text-secondary" },
  pedir_dato: { rotulo: "Falta el dato", clase: "bg-warning text-warning-foreground" },
  por_vencer: { rotulo: "Por vencer", clase: "bg-surface text-text-secondary" },
  por_acreditar: { rotulo: "Por acreditar", clase: "bg-warning text-warning-foreground" },
  demorada: { rotulo: "Demorada", clase: "bg-debt text-debt-foreground" },
};

/** Color de la píldora en la grilla, por tipo. Lo que falta, siempre en ámbar. */
function colorDe(e: EventoCalendario) {
  if (e.estado === "pedir_dato")
    return "bg-warning text-warning-foreground border border-dashed border-warning-foreground/40";
  switch (e.tipo) {
    case "venta":
      return "bg-accent-tint text-accent-text";
    case "cobro":
      return e.estado === "demorada"
        ? "bg-debt text-debt-foreground border border-debt-foreground/40"
        : e.estado === "por_acreditar"
          ? "bg-info/60 text-info-foreground"
          : "bg-info text-info-foreground";
    case "destete":
    case "tacto":
    case "servicio":
      return "bg-success text-success-foreground";
    case "sanidad":
      return "bg-debt text-debt-foreground";
    default:
      return "bg-surface text-text-secondary";
  }
}

const TIPOS_FILTRO = ["venta", "cobro", "pago", "compra", "destete", "tacto", "servicio", "sanidad", "conteo", "otro"];

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function diasDeGrilla(anio: number, mes: number) {
  const primero = new Date(anio, mes - 1, 1);
  const inicio = new Date(primero);
  inicio.setDate(1 - ((primero.getDay() + 6) % 7));
  const ultimo = new Date(anio, mes, 0);
  const celdas: Date[] = [];
  for (const d = new Date(inicio); d <= ultimo || celdas.length % 7 !== 0; d.setDate(d.getDate() + 1))
    celdas.push(new Date(d));
  return celdas;
}

/** Título corto para la píldora: sin el "Venta · " que ya dice el color. */
function corto(e: EventoCalendario) {
  return e.titulo.replace(/^(Venta|Cobro de cuota) · /, "");
}

function FilaEvento({
  e,
  editable,
  conFecha = true,
}: {
  e: EventoCalendario;
  editable: boolean;
  conFecha?: boolean;
}) {
  const contenido = (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-body-sm text-text-primary">
        {conFecha && <span className="text-text-muted">{formatDate(e.fecha)} · </span>}
        {e.titulo}
      </span>
      {e.detalle && <span className="text-caption text-text-secondary">{e.detalle}</span>}
      {e.respuesta && <span className="text-caption text-accent-text">{e.respuesta}</span>}
      {e.pregunta && e.estado !== "registrado" && (
        <span className="text-caption text-warning-foreground">Preguntar: {e.pregunta}</span>
      )}
    </span>
  );

  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-start gap-2">
        <span
          className={cn("mt-1.5 size-2 shrink-0 rounded-full", colorDe(e))}
          aria-hidden
        />
        {e.href ? (
          <Link href={e.href} className="hover:[&_span:first-child]:text-accent-text min-w-0 flex-1">
            {contenido}
          </Link>
        ) : (
          contenido
        )}
        <span
          className={cn(
            "text-caption shrink-0 rounded-sm px-1.5 py-0.5 font-medium",
            ESTADO[e.estado].clase,
          )}
        >
          {ESTADO[e.estado].rotulo}
        </span>
      </div>
      {editable && e.origen === "evento" && e.estado !== "registrado" && (
        <div className="pl-4">
          <ResponderEvento id={e.id} tipo={e.tipo} fecha={e.fecha} />
        </div>
      )}
    </li>
  );
}

export default async function CalendarioPage(props: PageProps<"/calendario">) {
  const params = await props.searchParams;
  const leer = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v) ?? "";
  };

  const [todos, { rol }] = await Promise.all([traerCalendario(), sesionActual()]);
  const editable = puedeEscribir(rol);

  const hoy = iso(new Date());
  const mesParam = /^\d{4}-(0[1-9]|1[0-2])$/.test(leer("mes")) ? leer("mes") : hoy.slice(0, 7);
  const [anio, mes] = mesParam.split("-").map(Number);
  const vista = ["mes", "agenda", "anio"].includes(leer("vista")) ? leer("vista") : "mes";
  const tipo = leer("tipo");
  const diaElegido = /^\d{4}-\d{2}-\d{2}$/.test(leer("dia")) ? leer("dia") : null;

  const visibles = todos.filter((e) => !tipo || e.tipo === tipo);
  const porDia = new Map<string, EventoCalendario[]>();
  for (const e of visibles) porDia.set(e.fecha, [...(porDia.get(e.fecha) ?? []), e]);
  // Dentro del día: primero lo que falta, después ventas, después el resto.
  const peso = (e: EventoCalendario) =>
    e.estado === "pedir_dato" ? 0 : e.tipo === "venta" ? 1 : 2;
  for (const [k, xs] of porDia) porDia.set(k, xs.sort((a, b) => peso(a) - peso(b)));

  const celdas = vista === "mes" ? diasDeGrilla(anio, mes) : [];

  const delMes = visibles
    .filter((e) => e.fecha.startsWith(mesParam))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const diasAgenda = [...new Set(delMes.map((e) => e.fecha))];
  const delAnio = visibles.filter((e) => e.fecha.startsWith(`${anio}-`));

  const anterior = iso(new Date(anio, mes - 2, 1)).slice(0, 7);
  const siguiente = iso(new Date(anio, mes, 1)).slice(0, 7);

  const url = (cambios: Record<string, string | null>) => {
    const base: Record<string, string | null> = { mes: mesParam, tipo, dia: diaElegido, vista: vista === "mes" ? null : vista };
    const q = new URLSearchParams(
      Object.entries({ ...base, ...cambios }).filter(
        (x): x is [string, string] => !!x[1],
      ),
    );
    return `/calendario?${q.toString()}`;
  };

  const proximos = visibles
    .filter(
      (e) =>
        (e.fecha >= hoy || e.estado === "por_acreditar") &&
        e.estado !== "pedir_dato",
    )
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .slice(0, 8);
  const pendientes = visibles
    .filter((e) => e.estado === "pedir_dato")
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const demorados = visibles
    .filter((e) => e.estado === "demorada")
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const delDia = diaElegido ? (porDia.get(diaElegido) ?? []) : [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <Link
            href={url({ mes: vista === "anio" ? `${anio - 1}-${mesParam.slice(5)}` : anterior, dia: null })}
            aria-label={vista === "anio" ? "Año anterior" : "Mes anterior"}
            className="border-border hover:bg-surface inline-flex size-9 items-center justify-center rounded-md border"
          >
            <RiArrowLeftSLine size={18} aria-hidden />
          </Link>
          <Link
            href={url({ mes: vista === "anio" ? `${anio + 1}-${mesParam.slice(5)}` : siguiente, dia: null })}
            aria-label={vista === "anio" ? "Año siguiente" : "Mes siguiente"}
            className="border-border hover:bg-surface inline-flex size-9 items-center justify-center rounded-md border"
          >
            <RiArrowRightSLine size={18} aria-hidden />
          </Link>
          <Link
            href={url({ mes: hoy.slice(0, 7), dia: vista === "mes" ? hoy : null })}
            className="border-border text-body-sm hover:bg-surface inline-flex h-9 items-center rounded-md border px-3"
          >
            Hoy
          </Link>
          <h2 className="text-h2 text-text-primary ml-2">
            {vista === "anio" ? anio : `${MESES[mes - 1]} ${anio}`}
          </h2>
        </div>
        {editable && <NuevoEvento />}
      </div>

      <nav aria-label="Vista del calendario" className="flex flex-wrap items-center gap-1 print:hidden">
        <span className="text-label text-text-muted mr-2 uppercase">Vista</span>
        {([ ["mes", "Mes"], ["agenda", "Agenda"], ["anio", "Año"] ] as const).map(([valor, rotulo]) => (
          <Link
            key={valor}
            href={url({ vista: valor === "mes" ? null : valor, dia: null })}
            aria-current={vista === valor ? "page" : undefined}
            className={cn(
              "text-body-sm rounded-md px-3 py-1.5 font-medium press",
              vista === valor
                ? "bg-accent-deep text-background"
                : "border-border text-text-secondary hover:bg-surface border",
            )}
          >
            {rotulo}
          </Link>
        ))}
      </nav>

      <div className={cn("grid gap-5", vista !== "anio" && "xl:grid-cols-[minmax(0,1fr)_340px]")}>
        {/* ------------------------------------------------ vista principal */}
        <section aria-label={vista === "anio" ? `Año ${anio}` : `${MESES[mes - 1]} ${anio}`} className="min-w-0">
          {vista === "anio" ? (
            <>
              <div className="border-border bg-surface/50 mb-4 flex flex-wrap gap-x-8 gap-y-2 rounded-lg border px-4 py-3 text-body-sm">
                <span><strong data-numeric className="text-text-primary tabular-nums">{delAnio.length}</strong> eventos en {anio}</span>
                <span><strong data-numeric className="text-text-primary tabular-nums">{new Set(delAnio.map((e) => e.fecha.slice(0, 7))).size}</strong> meses con actividad</span>
                <span><strong data-numeric className="text-text-primary tabular-nums">{delAnio.filter((e) => e.estado === "pedir_dato" || e.estado === "demorada").length}</strong> requieren seguimiento</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {MESES.map((nombre, i) => {
                  const numeroMes = i + 1;
                  const mesClave = `${anio}-${String(numeroMes).padStart(2, "0")}`;
                  const eventosMes = delAnio.filter((e) => e.fecha.startsWith(mesClave));
                  return (
                    <article key={mesClave} className="border-border bg-background overflow-hidden rounded-lg border">
                      <div className="border-border flex items-center justify-between border-b px-4 py-3">
                        <Link href={url({ mes: mesClave, vista: null, dia: null })} className="text-body-sm text-text-primary font-semibold hover:text-accent-text">{nombre}</Link>
                        <span className="text-caption text-text-muted tabular-nums">{eventosMes.length} {eventosMes.length === 1 ? "evento" : "eventos"}</span>
                      </div>
                      <div className="grid grid-cols-7 gap-0.5 px-3 pt-3 text-center">
                        {DIAS.map((dia) => <span key={dia} className="text-label text-text-muted py-1 uppercase">{dia.slice(0, 1)}</span>)}
                        {diasDeGrilla(anio, numeroMes).map((fecha) => {
                          const k = iso(fecha);
                          const enMes = fecha.getMonth() === i;
                          const cantidad = (porDia.get(k) ?? []).length;
                          return enMes ? (
                            <Link
                              key={k}
                              href={url({ mes: mesClave, vista: null, dia: k })}
                              title={`${formatDate(k)} · ${cantidad} ${cantidad === 1 ? "evento" : "eventos"}`}
                              aria-label={`${formatDate(k)}: ${cantidad} ${cantidad === 1 ? "evento" : "eventos"}`}
                              className={cn(
                                "text-caption relative flex h-8 items-center justify-center rounded-md tabular-nums hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent-text",
                                k === hoy ? "bg-accent-deep text-background font-semibold" : cantidad > 0 ? "text-text-primary font-semibold" : "text-text-muted",
                              )}
                            >
                              {fecha.getDate()}
                              {cantidad > 0 && <span aria-hidden className={cn("absolute bottom-0.5 size-1 rounded-full", k === hoy ? "bg-background" : "bg-accent-text")} />}
                            </Link>
                          ) : <span key={k} className="h-8" aria-hidden />;
                        })}
                      </div>
                      {eventosMes.length > 0 && (
                        <div className="border-border mx-3 mt-2 border-t py-2">
                          <Link href={url({ mes: mesClave, vista: "agenda", dia: null })} className="text-caption text-accent-text font-medium hover:underline">Ver agenda de {nombre.toLowerCase()} →</Link>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          ) : vista === "agenda" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-body-sm text-text-secondary">{delMes.length} {delMes.length === 1 ? "evento" : "eventos"} en {MESES[mes - 1].toLowerCase()}</p>
                <Link href={url({ vista: "anio", dia: null })} className="text-caption text-accent-text font-medium hover:underline">Ver año →</Link>
              </div>
              {diasAgenda.length > 0 ? diasAgenda.map((fecha) => (
                <article key={fecha} className={cn("border-border bg-background overflow-hidden rounded-lg border", fecha === hoy && "ring-accent-text ring-1")}>
                  <div className="border-border bg-surface/50 flex items-center justify-between border-b px-4 py-2.5">
                    <h3 className="text-body-sm text-text-primary font-semibold capitalize">
                      {new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${fecha}T12:00:00`))}
                      {fecha === hoy && <span className="text-caption text-accent-text ml-2 font-medium">Hoy</span>}
                    </h3>
                    <Link href={url({ mes: fecha.slice(0, 7), vista: null, dia: fecha })} className="text-caption text-accent-text font-medium hover:underline">Ver día</Link>
                  </div>
                  <ul className="divide-border divide-y">
                    {(porDia.get(fecha) ?? []).map((e) => <FilaEvento key={e.id} e={e} editable={editable} conFecha={false} />)}
                  </ul>
                </article>
              )) : <p className="border-border text-body-sm text-text-secondary rounded-lg border px-5 py-8 text-center">No hay eventos en {MESES[mes - 1].toLowerCase()} de {anio} con este filtro.</p>}
            </div>
          ) : (
          <>
          {/* Grilla desde md: siete columnas no entran en un teléfono. */}
          <div className="border-border hidden overflow-hidden rounded-lg border md:block">
            <div className="border-border bg-surface grid grid-cols-7 border-b">
              {DIAS.map((d) => (
                <div
                  key={d}
                  className="text-label text-text-muted px-2 py-2 text-center uppercase"
                >
                  {d}
                </div>
              ))}
            </div>
            <div className="divide-border grid grid-cols-7 [&>*]:border-border [&>*]:border-b [&>*]:border-r [&>*:nth-child(7n)]:border-r-0">
              {celdas.map((d) => {
                const k = iso(d);
                const eventos = porDia.get(k) ?? [];
                const fuera = d.getMonth() !== mes - 1;
                const esHoy = k === hoy;
                const elegido = k === diaElegido;
                const max = 3;
                return (
                  <div
                    key={k}
                    className={cn(
                      "relative flex min-h-28 flex-col gap-1 p-1.5",
                      fuera && "bg-surface/40",
                      elegido && "ring-accent-text ring-2 ring-inset",
                    )}
                  >
                    <Link
                      href={url({ dia: k, mes: k.slice(0, 7) })}
                      aria-label={`${formatDate(k)}: ${eventos.length} eventos`}
                      className="absolute inset-0"
                    />
                    <span
                      className={cn(
                        "text-caption relative inline-flex size-6 items-center justify-center self-start rounded-full",
                        esHoy
                          ? "bg-accent-text text-background font-semibold"
                          : fuera
                            ? "text-text-muted"
                            : "text-text-secondary",
                      )}
                    >
                      {d.getDate()}
                    </span>
                    {eventos.slice(0, max).map((e) => (
                      <Link
                        key={e.id}
                        href={e.href ?? url({ dia: k })}
                        title={`${e.titulo}${e.detalle ? ` · ${e.detalle}` : ""}`}
                        className={cn(
                          "text-caption relative truncate rounded-sm px-1.5 py-0.5 leading-tight hover:brightness-95",
                          colorDe(e),
                          fuera && "opacity-60",
                        )}
                      >
                        {corto(e)}
                      </Link>
                    ))}
                    {eventos.length > max && (
                      <Link
                        href={url({ dia: k })}
                        className="text-caption text-text-secondary hover:text-text-primary relative px-1.5"
                      >
                        {eventos.length - max} más
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* En teléfono, el mes conserva su forma de calendario. */}
          <div className="border-border overflow-hidden rounded-lg border md:hidden">
            <div className="border-border bg-surface grid grid-cols-7 border-b">
              {DIAS.map((d) => <span key={d} className="text-label text-text-muted py-2 text-center uppercase">{d.slice(0, 1)}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-0.5 p-2">
              {celdas.map((d) => {
                const k = iso(d);
                const fuera = d.getMonth() !== mes - 1;
                const cantidad = (porDia.get(k) ?? []).length;
                return (
                  <Link
                    key={k}
                    href={url({ dia: k, mes: k.slice(0, 7) })}
                    aria-label={`${formatDate(k)}: ${cantidad} ${cantidad === 1 ? "evento" : "eventos"}`}
                    className={cn(
                      "text-caption relative flex h-11 items-center justify-center rounded-md tabular-nums",
                      k === diaElegido ? "ring-accent-text bg-accent-tint text-accent-text ring-1 font-semibold" : k === hoy ? "bg-accent-deep text-background font-semibold" : fuera ? "text-text-muted" : "text-text-primary",
                    )}
                  >
                    {d.getDate()}
                    {cantidad > 0 && <span aria-hidden className={cn("absolute bottom-1 size-1 rounded-full", k === hoy && k !== diaElegido ? "bg-background" : "bg-accent-text")} />}
                  </Link>
                );
              })}
            </div>
            <p className="border-border text-caption text-text-secondary border-t px-3 py-2">{delMes.length} {delMes.length === 1 ? "evento" : "eventos"} este mes · seleccioná un día para verlos</p>
          </div>
          </>
          )}
        </section>

        {/* ------------------------------------------- aside: lo que hay que hacer */}
        {vista !== "anio" && <aside className="flex flex-col gap-5">
          {diaElegido && (
            <Panel
              label={formatDate(diaElegido)}
              aside={
                <Link href={url({ dia: null })} className="text-accent-text print:hidden">
                  Cerrar
                </Link>
              }
            >
              {delDia.length > 0 ? (
                <ul className="divide-border divide-y">
                  {delDia.map((e) => (
                    <FilaEvento key={e.id} e={e} editable={editable} conFecha={false} />
                  ))}
                </ul>
              ) : (
                <p className="text-body-sm text-text-secondary px-4 py-4">
                  Nada anotado este día.
                </p>
              )}
            </Panel>
          )}

          <Panel
            label="Próximos"
            ayuda="Lo que viene desde hoy: cuotas por cobrar y eventos cargados con fecha futura. Una cuota se da por cobrada sola 7 días después de vencer; si no entró, se avisa desde el detalle de la venta."
          >
            {proximos.length > 0 ? (
              <ul className="divide-border divide-y">
                {proximos.map((e) => (
                  <FilaEvento key={e.id} e={e} editable={editable} />
                ))}
              </ul>
            ) : (
              <p className="text-body-sm text-text-secondary px-4 py-4">
                No hay nada con fecha próxima.
              </p>
            )}
          </Panel>

          {demorados.length > 0 && (
            <Panel
              label="Cobros demorados"
              aside={`${demorados.length}`}
              ayuda="Cuotas que alguien avisó que no entraron. Cuentan como deuda hasta que se marquen cobradas desde el detalle de la venta."
            >
              <ul className="divide-border divide-y">
                {demorados.map((e) => (
                  <FilaEvento key={e.id} e={e} editable={editable} />
                ))}
              </ul>
            </Panel>
          )}

          <Panel
            label="Para preguntarle a Nicolás"
            aside={
              <span className="inline-flex items-center gap-2">
                {pendientes.length}
                <BotonImprimir />
              </span>
            }
            ayuda="Eventos que pasaron (o tendrían que haber pasado) pero no tienen datos. Cada uno trae la pregunta escrita. Cuando conteste, anotalo: si trae números de destete o tacto, se cargan también en Producción."
          >
            {pendientes.length > 0 ? (
              <ul className="divide-border divide-y">
                {pendientes.map((e) => (
                  <FilaEvento key={e.id} e={e} editable={editable} />
                ))}
              </ul>
            ) : (
              <p className="text-body-sm text-text-secondary px-4 py-4">
                No hay datos pendientes.
              </p>
            )}
          </Panel>
        </aside>}
      </div>
    </div>
  );
}
