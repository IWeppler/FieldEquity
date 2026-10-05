import { Stat } from "@/components/primitives/stat-strip";
import { InfoTip } from "@/components/primitives/info-tip";
import { ModalEditor } from "@/components/primitives/modal-editor";
import { Panel } from "@/components/dashboard/panel";
import { CamposEditor } from "@/components/configuracion/campos-editor";
import {
  ReceptividadPorCampo,
  UsosEditor,
} from "@/components/configuracion/usos-editor";
import { TasacionesEditor } from "@/components/configuracion/tasaciones-editor";
import {
  CobrosEditor,
  ContratoEditor,
} from "@/components/configuracion/alquiler-editor";
import {
  traerCampos,
  traerParametrosSistema,
  traerReceptividades,
  traerTasaciones,
  traerUsos,
} from "@/lib/datos/catalogos";
import { traerCobros, traerContratos } from "@/lib/datos/alquiler";
import { puedeEscribir, sesionActual } from "@/lib/supabase/servidor";
import { formatDate, formatHead, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Los campos: la tierra, para qué se usa y qué deja el alquiler.
 *
 * Es una pantalla de lectura. Cada campo tiene su ficha con los datos como
 * datos; lo que cambia —- un campo que pasa a alquilarse, una tasación nueva,
 * un cobro del canon—- se carga desde los botones, en un modal. Antes todo
 * esto vivía en Configuración como una grilla de inputs.
 *
 * El valor de la tierra es una estimación: las tasaciones se hacen a ojo, no
 * son un valor de mercado firme. Se dice así en cada lugar donde aparece.
 */

export const dynamic = "force-dynamic";

const CARD = "border-border rounded-lg border";

const USO: Record<string, { rotulo: string; clase: string }> = {
  ganadero: { rotulo: "Ganadero", clase: "bg-success text-success-foreground" },
  arrendado: { rotulo: "Alquilado", clase: "bg-info text-info-foreground" },
  arrendado_sin_canon: {
    rotulo: "Alquilado sin canon",
    clase: "bg-warning text-warning-foreground",
  },
};

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export default async function CamposPage() {
  const [campos, usos, tasaciones, receptividades, contratos, cobros, sistema, { rol }] =
    await Promise.all([
      traerCampos(),
      traerUsos(),
      traerTasaciones(),
      traerReceptividades(),
      traerContratos(),
      traerCobros(),
      traerParametrosSistema(),
      sesionActual(),
    ]);
  const editable = puedeEscribir(rol);
  const hoy = new Date().toISOString().slice(0, 10);

  const vigente = (id: string) =>
    usos.filter(
      (u) => u.establecimientoId === id && u.desde <= hoy && (u.hasta === null || u.hasta > hoy),
    );
  const ultimaTasacion = (id: string) =>
    tasaciones
      .filter((t) => t.establecimientoId === id && t.fecha <= hoy)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))[0] ?? null;

  const fichas = campos.map((c) => {
    const tasacion = ultimaTasacion(c.id);
    const valorHa = tasacion?.valorPorHectarea ?? c.valorPorHectarea ?? null;
    const usosHoy = vigente(c.id);
    const contrato = contratos.find((k) => k.establecimientoId === c.id) ?? null;
    return {
      campo: c,
      tasacion,
      valorHa,
      valor: valorHa && c.hectareas ? valorHa * c.hectareas : null,
      usosHoy,
      historial: usos
        .filter((u) => u.establecimientoId === c.id)
        .sort((a, b) => b.desde.localeCompare(a.desde)),
      tasacionesDelCampo: tasaciones
        .filter((t) => t.establecimientoId === c.id)
        .sort((a, b) => b.fecha.localeCompare(a.fecha)),
      receptividad: receptividades.get(c.id) ?? null,
      contrato,
      cobros: contrato ? cobros.filter((k) => k.contratoId === contrato.id) : [],
    };
  });

  const total = campos.reduce((a, c) => a + (c.hectareas ?? 0), 0);
  const ganadera = usos
    .filter((u) => u.uso === "ganadero" && u.desde <= hoy && (u.hasta === null || u.hasta > hoy))
    .reduce((a, u) => a + u.superficieHa, 0);
  const alquilada = usos
    .filter((u) => u.uso !== "ganadero" && u.desde <= hoy && (u.hasta === null || u.hasta > hoy))
    .reduce((a, u) => a + u.superficieHa, 0);
  const valorTierra = fichas.reduce((a, f) => a + (f.valor ?? 0), 0);

  const listaCampos = campos.map((c) => ({ id: c.id, nombre: c.nombre, hectareas: c.hectareas }));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          className={CARD}
          label="Superficie total"
          value={`${formatHead(total)} ha`}
          unit={`${campos.length} ${campos.length === 1 ? "campo" : "campos"}, todos propios`}
        />
        <Stat
          className={CARD}
          label="Ganadera hoy"
          value={`${formatHead(ganadera)} ha`}
          unit="La que sostiene hacienda"
          ayuda="Sale del uso de cada campo. Es la superficie con la que se calculan la carga y los kilos por hectárea."
        />
        <Stat
          className={CARD}
          label="Alquilada hoy"
          value={`${formatHead(alquilada)} ha`}
          unit={alquilada ? "Dada en alquiler a un tercero" : "Nada alquilado"}
        />
        <Stat
          className={CARD}
          label="Valor estimado de la tierra"
          value={formatUSD(valorTierra)}
          unit="Hectáreas por la última tasación"
          ayuda="Las tasaciones se hacen a ojo, no son un valor de mercado firme: tomalo como una referencia. Se actualiza con una tasación nueva."
        />
      </div>

      {editable && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-caption text-text-muted mr-1">Cargar o corregir:</span>
          <ModalEditor
            boton="Datos de los campos"
            titulo="Datos de los campos"
            descripcion="Nombre, ubicación y hectáreas de cada campo. Toda la tierra es propia y es el capital contra el que se mide el retorno."
          >
            <CamposEditor inicial={campos} />
          </ModalEditor>
          <ModalEditor
            boton="Uso de los campos"
            titulo="Uso de los campos"
            descripcion="Qué campo sostuvo hacienda y desde cuándo, y cuál se alquiló. Es historial: un cambio de uso se agrega con su fecha, no pisa el anterior."
            ancho="sm:max-w-4xl"
          >
            <UsosEditor
              campos={listaCampos}
              inicial={usos.map((u, i) => ({
                id: `uso-${i}`,
                establecimientoId: u.establecimientoId,
                campo: u.campo,
                desde: u.desde,
                hasta: u.hasta,
                uso: u.uso,
                superficieHa: u.superficieHa,
                canonUsdHa: u.canonUsdHa,
              }))}
            />
          </ModalEditor>
          <ModalEditor
            boton="Tasaciones"
            titulo="Tasación de la tierra"
            descripcion="Cuánto vale la hectárea de cada campo y desde cuándo. Es una estimación: se carga cuando cambia la referencia de la zona."
            ancho="sm:max-w-3xl"
          >
            <TasacionesEditor
              campos={listaCampos}
              inicial={tasaciones.map((t) => ({
                id: t.id,
                establecimientoId: t.establecimientoId,
                campo: t.campo,
                fecha: t.fecha,
                valorPorHectarea: t.valorPorHectarea,
                fuente: t.fuente,
              }))}
            />
          </ModalEditor>
          <ModalEditor
            boton="Receptividad"
            titulo="Receptividad"
            descripcion="Cuántos equivalentes vaca por hectárea aguanta cada campo. Contra esto se lee la carga animal."
          >
            <ReceptividadPorCampo
              campos={campos.map((c) => ({
                id: c.id,
                nombre: c.nombre,
                receptividadEvHa: receptividades.get(c.id) ?? null,
              }))}
            />
          </ModalEditor>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        {fichas.map((f) => (
          <section
            key={f.campo.id}
            className="border-border bg-background flex flex-col overflow-hidden rounded-lg border"
          >
            <header className="border-border flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
              <div>
                <h2 className="text-h2 text-text-primary">{f.campo.nombre}</h2>
                <p className="text-caption text-text-muted">
                  {f.campo.ubicacion ?? "Sin ubicación cargada"}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {f.usosHoy.length ? (
                  f.usosHoy.map((u) => (
                    <span
                      key={`${u.uso}-${u.desde}`}
                      className={cn("text-caption rounded-sm px-2 py-1 font-medium", USO[u.uso].clase)}
                    >
                      {USO[u.uso].rotulo} · {formatHead(u.superficieHa)} ha desde {formatDate(u.desde)}
                    </span>
                  ))
                ) : (
                  <span className="text-caption bg-surface text-text-muted rounded-sm px-2 py-1">
                    Sin uso cargado
                  </span>
                )}
              </div>
            </header>

            <dl className="border-border grid grid-cols-2 gap-x-4 gap-y-3 border-b px-4 py-4 sm:grid-cols-4">
              <div>
                <dt className="text-label text-text-muted uppercase">Superficie</dt>
                <dd data-numeric className="text-body text-text-primary font-semibold">
                  {f.campo.hectareas ? `${formatHead(f.campo.hectareas)} ha` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-label text-text-muted inline-flex items-center gap-1 uppercase">
                  Valor estimado
                  <InfoTip>
                    Hectáreas por la última tasación. Es a ojo: una referencia, no un precio
                    de venta.
                  </InfoTip>
                </dt>
                <dd data-numeric className="text-body text-text-primary font-semibold">
                  {f.valor ? formatUSD(f.valor) : "—"}
                </dd>
                <dd className="text-caption text-text-muted">
                  {f.valorHa
                    ? `USD ${formatHead(f.valorHa)}/ha${f.tasacion ? ` · ${formatDate(f.tasacion.fecha)}` : ""}`
                    : "Sin tasación"}
                </dd>
              </div>
              <div>
                <dt className="text-label text-text-muted uppercase">Receptividad</dt>
                <dd data-numeric className="text-body text-text-primary font-semibold">
                  {f.receptividad ? `${f.receptividad.toFixed(2)} EV/ha` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-label text-text-muted uppercase">Alquiler</dt>
                <dd className="text-body text-text-primary font-semibold">
                  {f.contrato
                    ? `${formatHead(f.contrato.kgPorHa)} kg ${f.contrato.cultivo}/ha`
                    : "No"}
                </dd>
                {f.contrato && (
                  <dd className="text-caption text-text-muted">
                    {formatHead(f.contrato.hectareas)} ha · desde {formatDate(f.contrato.vigenciaDesde)}
                  </dd>
                )}
              </div>
            </dl>

            <div className="grid gap-0 sm:grid-cols-2">
              <div className="border-border border-b px-4 py-3 sm:border-r">
                <p className="text-label text-text-muted mb-2 uppercase">Historial de uso</p>
                {f.historial.length ? (
                  <ul className="flex flex-col gap-1.5">
                    {f.historial.map((u) => (
                      <li key={`${u.uso}-${u.desde}`} className="text-body-sm text-text-secondary">
                        <span className="text-text-primary">{USO[u.uso].rotulo}</span> ·{" "}
                        {formatHead(u.superficieHa)} ha · {formatDate(u.desde)} a{" "}
                        {u.hasta ? formatDate(u.hasta) : "hoy"}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body-sm text-text-muted">Sin historial.</p>
                )}
              </div>
              <div className="border-border border-b px-4 py-3">
                <p className="text-label text-text-muted mb-2 uppercase">Tasaciones</p>
                {f.tasacionesDelCampo.length ? (
                  <ul className="flex flex-col gap-1.5">
                    {f.tasacionesDelCampo.slice(0, 6).map((t) => (
                      <li
                        key={t.id}
                        className="text-body-sm text-text-secondary flex justify-between gap-3"
                      >
                        <span>{formatDate(t.fecha)}</span>
                        <span data-numeric className="text-text-primary">
                          USD {formatHead(t.valorPorHectarea)}/ha
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body-sm text-text-muted">Sin tasaciones cargadas.</p>
                )}
              </div>
            </div>

            {!f.contrato && f.usosHoy.some((u) => u.uso === "arrendado") && (
              <div className="bg-warning flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <p className="text-body-sm text-warning-foreground max-w-[48ch]">
                  Está alquilado pero no tiene el contrato cargado: sin él no se sabe
                  cuánto deja el alquiler ni cuándo se cobra.
                </p>
                {editable && (
                  <ModalEditor
                    boton="Cargar contrato"
                    titulo={`Contrato de alquiler · ${f.campo.nombre}`}
                    descripcion="El canon son kilos de mercadería por hectárea, no un importe: vale lo que valga el día de cada cobro."
                  >
                    <ContratoEditor
                      contrato={null}
                      campos={listaCampos}
                      fuentePorDefecto={sistema.fuentePrecioCommodity}
                    />
                  </ModalEditor>
                )}
              </div>
            )}

            {f.contrato && (
              <div className="flex flex-col gap-3 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-label text-text-muted inline-flex items-center gap-1 uppercase">
                    Cobros del alquiler
                    <InfoTip>
                      El canon son kilos de {f.contrato.cultivo} por hectárea: cada cobro vale lo
                      que valía la mercadería ese día. Se cobra en{" "}
                      {f.contrato.mesesDeCobro.map((m) => MESES[m - 1]).join(" y ")}.
                    </InfoTip>
                  </p>
                  {editable && (
                    <div className="flex flex-wrap gap-2">
                      <ModalEditor
                        boton="Contrato"
                        titulo={`Contrato de alquiler · ${f.campo.nombre}`}
                        descripcion="El canon son kilos de mercadería por hectárea, no un importe: vale lo que valga el día de cada cobro."
                      >
                        <ContratoEditor
                          contrato={f.contrato}
                          campos={listaCampos}
                          fuentePorDefecto={sistema.fuentePrecioCommodity}
                        />
                      </ModalEditor>
                      <ModalEditor
                        boton="Registrar cobro"
                        titulo={`Cobros del alquiler · ${f.campo.nombre}`}
                        descripcion="Cada cobro con el precio de la mercadería de ese día. Los cobros de un año pueden caer a precios muy distintos: se guardan por separado."
                        ancho="sm:max-w-3xl"
                      >
                        <CobrosEditor
                          contrato={f.contrato}
                          cobros={f.cobros}
                          fuentePorDefecto={sistema.fuentePrecioCommodity}
                        />
                      </ModalEditor>
                    </div>
                  )}
                </div>
                {f.cobros.length ? (
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="text-label text-text-muted uppercase">
                        <th className="border-border border-b py-1.5 text-left">Fecha</th>
                        <th className="border-border border-b py-1.5 text-right">Kilos</th>
                        <th className="border-border border-b py-1.5 text-right">USD</th>
                        <th className="border-border border-b py-1.5 text-right">USD/ha</th>
                      </tr>
                    </thead>
                    <tbody className="text-body-sm">
                      {f.cobros
                        .slice()
                        .sort((a, b) => b.fecha.localeCompare(a.fecha))
                        .map((k) => (
                          <tr key={k.id} className="border-border border-b last:border-b-0">
                            <td className="py-1.5">{formatDate(k.fecha)}</td>
                            <td data-numeric className="py-1.5 text-right">
                              {formatHead(k.kgTotales)}
                            </td>
                            <td data-numeric className="py-1.5 text-right">
                              {k.montoUsd !== null ? formatUSD(k.montoUsd) : "—"}
                            </td>
                            <td data-numeric className="py-1.5 text-right">
                              {k.usdPorHa !== null ? formatUSD(k.usdPorHa, { decimals: 1 }) : "—"}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-body-sm text-text-muted">
                    Todavía no hay cobros cargados del alquiler.
                  </p>
                )}
              </div>
            )}
          </section>
        ))}
      </div>

      {fichas.length === 0 && (
        <Panel label="Campos">
          <p className="text-body-sm text-text-secondary px-4 py-6">
            No hay campos cargados. Se cargan con “Datos de los campos”.
          </p>
        </Panel>
      )}
    </div>
  );
}
