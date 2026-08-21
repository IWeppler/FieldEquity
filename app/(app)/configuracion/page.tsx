import { RiPriceTag3Line } from "@remixicon/react";

import { DataTable, type Column } from "@/components/primitives/data-table";
import { EmptyState } from "@/components/primitives/empty-state";
import { Button } from "@/components/primitives/button";
import { Field, Input } from "@/components/primitives/input";
import { CATEGORIAS, POTREROS, ESTABLECIMIENTO } from "@/lib/fixtures";
import { formatHead } from "@/lib/format";

type Potrero = (typeof POTREROS)[number];

const potreroCols: Column<Potrero>[] = [
  { key: "nombre", header: "Potrero", primary: true, cell: (p) => p.nombre },
  {
    key: "ha",
    header: "Hectáreas",
    numeric: true,
    cell: (p) => <span data-numeric>{formatHead(p.hectareas)}</span>,
  },
];

export default function ConfiguracionPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="hidden lg:block">
        <h1 className="text-display text-text-primary">Configuración</h1>
        <p className="text-body text-text-secondary mt-1">
          Categorías, potreros y precios de referencia
        </p>
      </header>

      <section className="max-w-md">
        <h2 className="text-h2 text-text-primary mb-4">Establecimiento</h2>
        <div className="flex flex-col gap-5">
          <Field label="Nombre" htmlFor="nombre">
            <Input id="nombre" defaultValue={ESTABLECIMIENTO.nombre} />
          </Field>
          <Field
            label="Ubicación"
            htmlFor="ubicacion"
            hint="Partido y provincia"
          >
            <Input id="ubicacion" defaultValue={ESTABLECIMIENTO.ubicacion} />
          </Field>
          <div className="hidden lg:block">
            <Button size="field">Guardar</Button>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-4">Potreros</h2>
        <DataTable
          columns={potreroCols}
          rows={[...POTREROS]}
          rowKey={(p) => p.nombre}
        />
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-4">
          Categorías de hacienda
        </h2>
        <ul className="flex flex-wrap gap-2">
          {CATEGORIAS.map((c) => (
            <li
              key={c}
              className="border-border bg-surface text-body-sm text-text-primary rounded-pill border px-4 py-2"
            >
              {c}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-h2 text-text-primary mb-4">
          Precios de referencia
        </h2>
        <EmptyState
          icon={RiPriceTag3Line}
          title="Cargá el primer precio de referencia"
          hint="Con el precio de mercado por categoría, el dashboard puede comparar lo que valés contra lo que estás realizando en cada venta."
          action={
            <Button size="field" className="hidden lg:inline-flex">
              Cargar precio
            </Button>
          }
        />
      </section>
    </div>
  );
}
