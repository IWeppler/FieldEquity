import Link from "next/link";
import { RiArrowRightLine, RiHomeGearLine } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { ModalEditor } from "@/components/primitives/modal-editor";
import { Stat } from "@/components/primitives/stat-strip";
import { CobrosEditor } from "@/components/configuracion/alquiler-editor";
import {
  rentaDelPeriodo,
  traerCobros,
  traerContratos,
  type Cobro,
} from "@/lib/datos/alquiler";
import { traerParametrosSistema } from "@/lib/datos/catalogos";
import { ejercicioActual, rangoDe } from "@/lib/datos/ejercicio-elegido";
import { puedeEscribir, sesionActual } from "@/lib/supabase/servidor";
import { formatDate, formatHead, formatUSD } from "@/lib/format";

/**
 * Los cobros del alquiler, como una operación más.
 *
 * El alquiler es plata que entra, igual que una venta: se carga acá. El
 * contrato —- cuántos kilos por hectárea, de qué mercadería, cuándo se cobra
 * —- vive en la ficha del campo, porque es un dato de la tierra y cambia poco.
 * Cada cobro congela el precio de la mercadería y el dólar de su día.
 */

export const dynamic = "force-dynamic";

const CARD = "border-border rounded-lg border";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const columnas: Column<Cobro>[] = [
  {
    key: "fecha",
    header: "Cobro",
    primary: true,
    cell: (c) => `${c.campo} · ${formatDate(c.fecha)}`,
  },
  {
    key: "kg",
    header: "Mercadería",
    numeric: true,
    ayuda: "Kilos de mercadería que representó el cobro, según el contrato.",
    cell: (c) => <span data-numeric>{formatHead(c.kgTotales)} kg</span>,
  },
  {
    key: "precio",
    header: "Precio",
    numeric: true,
    ayuda: "El precio de la mercadería el día del cobro, con su fuente. Queda congelado.",
    cell: (c) => (
      <span className="flex flex-col items-end">
        <span data-numeric>
          {c.precioCommodity.toLocaleString("es-AR")} /{c.unidadPrecio}
        </span>
        <span className="text-caption text-text-muted">{c.fuentePrecio}</span>
      </span>
    ),
  },
  {
    key: "usd",
    header: "Cobrado",
    numeric: true,
    cell: (c) => (
      <span data-numeric className="font-semibold">
        {c.montoUsd !== null ? formatUSD(c.montoUsd) : "—"}
      </span>
    ),
  },
  {
    key: "ha",
    header: "USD por ha",
    numeric: true,
    ayuda: "Lo que dejó el cobro por hectárea alquilada. Es lo que se compara contra lo que deja una hectárea ganadera.",
    cell: (c) => (
      <span data-numeric>
        {c.usdPorHa !== null ? formatUSD(c.usdPorHa, { decimals: 1 }) : "—"}
      </span>
    ),
  },
];

export default async function AlquileresPage(
  props: PageProps<"/operaciones/alquileres">,
) {
  const params = await props.searchParams;
  const [{ elegido }, contratos, cobros, sistema, { rol }] = await Promise.all([
    ejercicioActual(params.ejercicio),
    traerContratos(),
    traerCobros(),
    traerParametrosSistema(),
    sesionActual(),
  ]);
  const rango = rangoDe(elegido);
  const delEjercicio = rango
    ? cobros.filter((c) => c.fecha >= rango.desde && c.fecha <= rango.hasta)
    : cobros;
  const renta = rango
    ? rentaDelPeriodo(cobros, contratos, rango.desde, rango.hasta)
    : null;
  const editable = puedeEscribir(rol);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          className={CARD}
          label="Cobrado en el ejercicio"
          value={formatUSD(renta?.cobrado ?? 0)}
          unit={
            renta
              ? `${renta.cobros.length} de ${renta.cobrosEsperados} cobros previstos`
              : "Elegí un ejercicio"
          }
          ayuda="Lo que efectivamente entró por alquiler en el ejercicio elegido arriba. No se proyecta el cobro que falta: dependería del precio de la mercadería ese día."
        />
        <Stat
          className={CARD}
          label="Por hectárea alquilada"
          value={renta && renta.hectareas ? formatUSD(renta.usdPorHa, { decimals: 1 }) : "—"}
          unit={renta?.hectareas ? `${formatHead(renta.hectareas)} ha alquiladas` : "Sin contrato vigente"}
        />
        <Stat
          className={CARD}
          label="Contratos"
          value={String(contratos.length)}
          unit={
            contratos.length
              ? contratos.map((c) => `${c.campo}: ${formatHead(c.kgPorHa)} kg ${c.cultivo}/ha`).join(" · ")
              : "Ninguno cargado"
          }
          ayuda="El contrato se carga en la ficha del campo (Campos): kilos de mercadería por hectárea, cultivo, hectáreas, vigencia y meses de cobro."
        />
        <Stat
          className={CARD}
          label="Meses de cobro"
          value={
            contratos.length
              ? [...new Set(contratos.flatMap((c) => c.mesesDeCobro))]
                  .sort((a, b) => a - b)
                  .map((m) => MESES[m - 1])
                  .join(" y ")
              : "—"
          }
          unit="Según el contrato"
        />
      </div>

      {contratos.length === 0 ? (
        <div className="bg-warning flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3">
          <p className="text-body-sm text-warning-foreground max-w-[60ch]">
            Para cargar cobros de alquiler primero tiene que estar el contrato:
            cada cobro se valúa en kilos de mercadería por hectárea. El contrato
            se carga en la ficha del campo alquilado.
          </p>
          <Link
            href="/campos"
            className="text-body-sm text-warning-foreground inline-flex items-center gap-1 font-semibold underline"
          >
            Ir a Campos
            <RiArrowRightLine size={15} aria-hidden />
          </Link>
        </div>
      ) : (
        editable && (
          <div className="flex flex-wrap items-center gap-2">
            {contratos.map((k) => (
              <ModalEditor
                key={k.id}
                boton={contratos.length > 1 ? `Registrar cobro · ${k.campo}` : "Registrar cobro"}
                titulo={`Cobro del alquiler · ${k.campo}`}
                descripcion="Kilos de mercadería y su precio ese día. El importe sale solo; se guarda con el dólar del día."
                ancho="sm:max-w-3xl"
              >
                <CobrosEditor
                  contrato={k}
                  cobros={cobros.filter((c) => c.contratoId === k.id)}
                  fuentePorDefecto={sistema.fuentePrecioCommodity}
                />
              </ModalEditor>
            ))}
          </div>
        )
      )}

      <DataTable
        columns={columnas}
        rows={delEjercicio.slice().sort((a, b) => b.fecha.localeCompare(a.fecha))}
        rowKey={(c) => c.id}
        empty={
          <EmptyState
            icon={RiHomeGearLine}
            title="Todavía no hay cobros de alquiler en este ejercicio"
            hint="Se cargan con “Registrar cobro” una vez que el contrato está en la ficha del campo."
          />
        }
      />
    </div>
  );
}
