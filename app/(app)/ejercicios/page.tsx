import Link from "next/link";
import { RiArrowRightLine } from "@remixicon/react";

import { PanelCierre } from "@/components/ejercicios/panel-cierre";
import { calcularTodos } from "@/lib/datos/cierre";
import { traerSupuestos, type Supuesto } from "@/lib/supuestos";
import { cn } from "@/lib/utils";
import { ModalEditor } from "@/components/primitives/modal-editor";
import { EjerciciosEditor } from "@/components/configuracion/tasaciones-editor";
import { AperturaEditor } from "@/components/configuracion/apertura-editor";
import { traerEjercicios } from "@/lib/datos/ejercicios";
import { traerParametrosSistema } from "@/lib/datos/catalogos";
import { puedeEscribir, sesionActual } from "@/lib/supabase/servidor";

/**
 * Ejercicios: el cierre de cada campaña y todo lo que el sistema da por
 * sentado.
 *
 * Las dos cosas juntas porque son la misma pregunta desde dos lados. El cierre
 * dice a qué número llegó el sistema; los supuestos dicen con qué lo calculó.
 * Un resultado sin sus supuestos a la vista es un número que nadie puede
 * discutir —- y en este sistema, que calcula bastante, eso es exactamente lo
 * que hay que evitar.
 */

const TONO: Record<Supuesto["estado"], string> = {
  cargado: "text-accent-text",
  supuesto: "text-text-muted",
  falta: "text-danger-foreground",
};

const ROTULO: Record<Supuesto["estado"], string> = {
  cargado: "cargado",
  supuesto: "supuesto",
  falta: "falta",
};

export default async function EjerciciosPage() {
  const [calculos, supuestos, ejercicios, sistema, { rol }] = await Promise.all([
    calcularTodos(),
    traerSupuestos(),
    traerEjercicios(),
    traerParametrosSistema(),
    sesionActual(),
  ]);

  const aConfirmar = supuestos.filter((s) => s.estado !== "cargado").length;

  return (
    <div className="flex flex-col gap-8">
      {/* El calendario de campañas y el capital con que abre cada una vivían
          en Configuración; son de los ejercicios, así que están acá. */}
      {puedeEscribir(rol) && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-caption text-text-muted mr-1">Cargar o corregir:</span>
          <ModalEditor
            boton="Calendario de ejercicios"
            titulo="Calendario de ejercicios"
            descripcion="Con qué mes abre la campaña y las fechas de cada ejercicio. Julio a junio es lo habitual."
            ancho="sm:max-w-3xl"
          >
            <EjerciciosEditor
              ejercicios={ejercicios.map((e) => ({
                etiqueta: e.etiqueta,
                desde: e.desde,
                hasta: e.hasta,
                cerradoAl: e.cerradoAl,
              }))}
              mesDeInicio={sistema.mesInicioEjercicio}
            />
          </ModalEditor>
          <ModalEditor
            boton="Capital de apertura"
            titulo="Capital de apertura"
            descripcion="Con qué tierra y qué hacienda arranca cada campaña. Es contra esto que se mide el retorno."
            ancho="sm:max-w-3xl"
          >
            <AperturaEditor ejercicios={ejercicios} />
          </ModalEditor>
        </div>
      )}

      <section>
        <h2 className="text-h2 text-text-primary mb-1">Cierre de ejercicio</h2>
        <p className="text-body-sm text-text-secondary mb-4">
          Cada campaña calculada con la misma fórmula: ventas menos gasto
          operativo más variación de hacienda, y el retorno sobre el capital de
          apertura.
        </p>
        <PanelCierre calculos={calculos} />
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-1">Supuestos</h2>
        <p className="text-body-sm text-text-secondary mb-4">
          Con qué está calculando el sistema.{" "}
          {aConfirmar > 0 && (
            <>
              Hay{" "}
              <strong className="text-text-primary font-semibold">
                {aConfirmar} sin confirmar
              </strong>
              : mientras estén así, los números que dependen de ellos son
              provisorios.
            </>
          )}
        </p>

        <div className="border-border divide-border divide-y overflow-hidden rounded-lg border">
          {supuestos.map((s) => (
            <div
              key={s.nombre}
              className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-body-sm text-text-primary font-medium">
                  {s.nombre}
                </p>
                <p className="text-caption text-text-muted">
                  {s.origen} · afecta {s.afecta}
                </p>
              </div>

              <div className="flex shrink-0 items-baseline gap-3">
                <span
                  data-numeric
                  className="text-body-sm text-text-primary text-right"
                >
                  {s.valor}
                </span>
                <span
                  className={cn("text-caption w-16 text-right", TONO[s.estado])}
                >
                  {ROTULO[s.estado]}
                </span>
                {s.donde ? (
                  <Link
                    href={s.donde}
                    className="text-accent-text hover:text-accent-deep"
                    aria-label={`Ir a cambiar ${s.nombre}`}
                  >
                    <RiArrowRightLine size={16} aria-hidden />
                  </Link>
                ) : (
                  <span className="w-4" />
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
