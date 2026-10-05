import Link from "next/link";
import type { ReactNode } from "react";
import { RiArrowRightLine, RiLeafLine } from "@remixicon/react";

import { TokenCatalog } from "@/components/design-system/token-catalog";
import { ControlPlayground } from "@/components/design-system/control-playground";
import { HistoriaCierres } from "@/components/dashboard/historia-cierres";
import { Panel } from "@/components/dashboard/panel";
import { MonedaProvider } from "@/components/moneda/moneda-provider";
import { DataTable, type Column } from "@/components/primitives/data-table";
import { MoneyValue } from "@/components/primitives/money-value";
import { Stat, StatRow, StatStrip } from "@/components/primitives/stat-strip";
import { VENTAS } from "@/lib/muestra";
import { formatDate, formatHead, formatPricePerKg } from "@/lib/format";

export const metadata = { title: "Sistema de diseño · FieldEquity" };

const columns: Column<(typeof VENTAS)[number]>[] = [
  { key: "venta", header: "Venta", primary: true, cell: (v) => <span className="font-medium">{v.categoria} · {formatDate(v.fecha)}</span> },
  { key: "comprador", header: "Comprador", cell: (v) => <span className="text-text-secondary">{v.comprador}</span> },
  { key: "cabezas", header: "Cabezas", numeric: true, cell: (v) => formatHead(v.cabezas) },
  { key: "precio", header: "Por kilo", numeric: true, cell: (v) => formatPricePerKg(v.precioPorKg) },
  { key: "total", header: "Importe", numeric: true, cell: (v) => <MoneyValue value={v.total} className="font-semibold" /> },
];

function Seccion({ id, titulo, descripcion, children }: { id: string; titulo: string; descripcion: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="mb-5">
        <h2 className="text-h1 font-semibold">{titulo}</h2>
        <p className="text-body-sm text-text-secondary mt-2 max-w-3xl">{descripcion}</p>
      </div>
      {children}
    </section>
  );
}

export default function DesignSystemPage() {
  return (
    <MonedaProvider inicial="USD" tipoCambio={1525} fechaTipoCambio="2026-10-04">
      <div className="bg-canvas h-dvh overflow-y-auto">
        <header className="border-border bg-background/95 sticky top-0 z-20 border-b backdrop-blur">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-[var(--page-gutter)] py-3">
            <Link href="/design-system" className="flex items-center gap-2 text-body-sm font-semibold"><span className="bg-accent-soft text-accent-deep flex size-8 items-center justify-center rounded-full"><RiLeafLine size={18} aria-hidden /></span>FieldEquity <span className="text-text-muted ml-1 font-normal">/ Sistema de diseño</span></Link>
            <nav aria-label="Secciones del sistema de diseño" className="flex gap-5 text-caption text-text-secondary">
              <a href="#muestra" className="hover:text-accent-text">Muestra</a><a href="#componentes" className="hover:text-accent-text">Componentes</a><a href="#tokens" className="hover:text-accent-text">Tokens</a>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-[1280px] space-y-12 px-[var(--page-gutter)] pt-9 pb-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-label text-accent-text font-semibold uppercase">Fundaciones del producto</p>
              <h1 className="text-display mt-2 font-semibold">Información clara, decisiones más simples.</h1>
              <p className="text-body text-text-secondary mt-3 max-w-2xl">Una base visual para leer el patrimonio y trabajar con los datos del campo. Superficies tranquilas, cifras legibles y estados consistentes.</p>
            </div>
            <Link href="/dashboard/inversor" className="text-caption text-accent-text inline-flex items-center gap-1 font-medium hover:underline">Abrir panel del inversor<RiArrowRightLine size={16} aria-hidden /></Link>
          </div>

          <Seccion id="muestra" titulo="El sistema en contexto" descripcion="Datos de muestra para revisar la jerarquía y la composición. No representan la posición actual de la inversión.">
            <div className="grid gap-4 lg:grid-cols-[1fr_1.7fr]">
              <div className="border-accent-hover bg-accent-soft rounded-lg border p-5">
                <p className="text-body-sm text-accent-deep font-medium">Campos valuados</p>
                <p data-numeric className="text-metric-xl text-accent-deep mt-3 font-semibold">USD 1.169.000</p>
                <p className="text-caption text-accent-deep mt-2">Según la última tasación informada</p>
                <div className="border-accent-deep/15 mt-6 grid grid-cols-2 gap-4 border-t pt-4">
                  <div><p className="text-caption text-accent-deep">Superficie</p><p data-numeric className="text-body mt-1 font-semibold">1.810 ha</p></div>
                  <div><p className="text-caption text-accent-deep">Valor por hectárea</p><p data-numeric className="text-body mt-1 font-semibold">USD 646</p></div>
                </div>
              </div>
              <Panel label="Posiciones y resultado" aside="Muestra en USD" bodyClassName="p-0">
                <StatStrip className="rounded-none border-0 shadow-none">
                  <StatRow cols={3}><Stat label="Hacienda" value="USD 364.311" unit="Stock a precio de referencia" /><Stat label="Caja y bancos" value="USD 72.648" unit="Saldos informados" /><Stat label="Último retorno" value="5,8%" unit="Ejercicio cerrado" /></StatRow>
                </StatStrip>
                <div className="border-border-subtle text-caption text-text-secondary mx-5 border-t py-4">Cada cifra indica su base: tasación, stock, saldos o resultado del ejercicio.</div>
              </Panel>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
              <Panel label="Evolución de activos productivos" aside="Ejercicios cerrados" bodyClassName="p-4">
                <HistoriaCierres cierres={[
                  { fecha: "2022-06-30", etiqueta: "2021/22", campos: 1169000, hacienda: 900000 },
                  { fecha: "2023-06-30", etiqueta: "2022/23", campos: 1169000, hacienda: 1000000 },
                  { fecha: "2024-06-30", etiqueta: "2023/24", campos: 1169000, hacienda: 1120000 },
                  { fecha: "2025-06-30", etiqueta: "2024/25", campos: 1169000, hacienda: 1080000 },
                  { fecha: "2026-06-30", etiqueta: "2025/26", campos: 1169000, hacienda: 1242535 },
                ]} />
              </Panel>
              <Panel label="Estados del negocio" aside="Texto + color" bodyClassName="p-5">
                <div className="space-y-3">
                  {[
                    { clase: "bg-success text-success-foreground", nombre: "Confirmado", detalle: "Cobro con fecha efectiva registrada" },
                    { clase: "bg-info text-info-foreground", nombre: "Previsto", detalle: "Cuota que aún no venció" },
                    { clase: "bg-warning text-warning-foreground", nombre: "Por revisar", detalle: "Falta un dato para completar la valuación" },
                    { clase: "bg-debt text-debt-foreground", nombre: "Demorado", detalle: "Cuota avisada como pendiente" },
                    { clase: "bg-danger text-danger-foreground", nombre: "Error", detalle: "Dato inválido que requiere corrección" },
                  ].map((estado) => <div key={estado.nombre} className="border-border-subtle flex items-start gap-3 border-b pb-3 last:border-0"><span className={`text-caption shrink-0 rounded-sm px-2 py-1 font-medium ${estado.clase}`}>{estado.nombre}</span><p className="text-caption text-text-secondary pt-1">{estado.detalle}</p></div>)}
                </div>
              </Panel>
            </div>
          </Seccion>

          <Seccion id="componentes" titulo="Componentes compartidos" descripcion="Botones en frase normal, controles con contorno visible, estados de error y foco de teclado. En móvil, los campos y las acciones principales tienen una altura mínima de 48 px.">
            <ControlPlayground />
            <div className="mt-6">
              <h3 className="text-h3 mb-3 font-semibold">Tabla de operaciones</h3>
              <DataTable columns={columns} rows={VENTAS.slice(0, 4)} rowKey={(v) => `${v.fecha}-${v.categoria}`} />
            </div>
          </Seccion>

          <Seccion id="tokens" titulo="Tokens y reglas de uso" descripcion="app/tokens.css define la base. app/globals.css la conecta con Tailwind y shadcn. Las muestras y los ratios de esta guía se calculan a partir del CSS real del navegador.">
            <TokenCatalog />
          </Seccion>
          <footer className="border-border text-caption text-text-muted border-t pt-5">FieldEquity · Switzer variable · Base de espaciado de 4 px · Contenido financiero con cifras tabulares</footer>
        </main>
      </div>
    </MonedaProvider>
  );
}
