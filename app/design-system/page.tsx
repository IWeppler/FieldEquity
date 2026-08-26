import type { CSSProperties } from "react";
import { MonedaProvider } from "@/components/moneda/moneda-provider";
import { RiPriceTag3Line } from "@remixicon/react";

import {
  StatStrip,
  StatRow,
  Stat,
  StatHero,
} from "@/components/primitives/stat-strip";
import { PeriodSelector } from "@/components/primitives/period-selector";
import { PatrimonioChart } from "@/components/charts/patrimonio-chart";
import { SerieOComparacion } from "@/components/charts/serie-o-comparacion";
import { MoneyValue } from "@/components/primitives/money-value";
import { HeadCount } from "@/components/primitives/head-count";
import { EmptyState } from "@/components/primitives/empty-state";
import { Button } from "@/components/primitives/button";
import { Field, Input } from "@/components/primitives/input";
import { DataTable, type Column } from "@/components/primitives/data-table";
import {
  RESUMEN,
  VENTAS,
  HISTORIA_MENSUAL,
  HISTORIA_ESCASA,
} from "@/lib/fixtures";
import {
  formatDate,
  formatHead,
  formatKg,
  formatPercent,
  formatPricePerKg,
  formatMoneda,
} from "@/lib/format";

export const metadata = {
  title: "Design System · FieldEquity",
};

/* -------------------------------------------------------------------------
   Contraste calculado, no escrito a mano.
   Si alguien cambia un token, el ratio de esta página cambia con el.
   ---------------------------------------------------------------------- */

function channels(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function ratio(a: string, b: string): string {
  return contrast(a, b).toFixed(2) + ":1";
}

/** AA texto normal = 4.5, texto grande = 3.0, objeto gráfico = 3.0 */
function grade(value: number, kind: "text" | "large" | "object") {
  const min = kind === "text" ? 4.5 : 3;
  return value >= min ? "AA" : "—";
}

/* ---------------------------------------------------------------------- */

const BACKGROUND = "#fefffe";
const SURFACE = "#edefeb";

const NEUTRALS = [
  {
    token: "--background",
    hex: "#fefffe",
    role: "Fondo de la aplicación",
    fixed: true,
  },
  {
    token: "--surface",
    hex: "#edefeb",
    role: "Cards, filas alternas, barras",
    fixed: true,
  },
  {
    token: "--text-primary",
    hex: "#0e0f0c",
    role: "Títulos, números, texto de tabla",
    fixed: true,
  },
  {
    token: "--text-secondary",
    hex: "#454745",
    role: "Texto de apoyo, encabezados de columna",
    fixed: true,
  },
  {
    token: "--text-muted",
    hex: "#6a6d68",
    role: "Placeholders y metadatos",
    fixed: false,
    why: "Pasa AA sobre background Y sobre surface. El metadato se lee al sol, no es decorativo.",
  },
  {
    token: "--border",
    hex: "#d6d9d3",
    role: "Hairline default — el token más usado",
    fixed: false,
    why: "Un punto más fuerte que el hairline típico: a 1.25 la tabla se vuelve un bloque de números bajo sol directo.",
  },
  {
    token: "--border-strong",
    hex: "#93968e",
    role: "Hover, énfasis, contorno de control",
    fixed: false,
    why: "3.00:1 exacto — el mínimo AA para objeto gráfico, así que no hace falta un cuarto token para bordes de control.",
  },
];

const ACCENTS = [
  {
    token: "--accent-deep",
    hex: "#052f1b",
    role: "Superficies oscuras; texto sobre lima",
  },
  {
    token: "--accent-text",
    hex: "#17603a",
    role: "Links, iconos de acento, variaciones positivas",
  },
  {
    token: "--accent-soft",
    hex: "#a9e665",
    role: "ACCIÓN PRIMARIA — relleno, nunca texto. También secundario y series de gráfico",
  },
  { token: "--accent-tint", hex: "#ebf3eb", role: "Fondo tintado sutil" },
];

const SEMANTIC = [
  {
    name: "info",
    bg: "#eaf2fb",
    text: "#1d5a93",
    sample: "Tipo de cambio actualizado",
    note: "Fondo cambiado: el #ecf8f8 original era cian contra un texto azul.",
  },
  {
    name: "success",
    bg: "#e3f2e7",
    text: "#17603a",
    sample: "Venta registrada",
    note: "Reusa --accent-text: acá positivo y marca son el mismo verde.",
  },
  {
    name: "warning",
    bg: "#fbf1de",
    text: "#7d5106",
    sample: "Falta peso de faena",
    note: null,
  },
  {
    name: "danger",
    bg: "#fbeceb",
    text: "#9f2318",
    sample: "El pago supera el total",
    note: null,
  },
  {
    name: "debt",
    bg: "#faeef2",
    text: "#7a3a5c",
    sample: "Vencida hace 47 días",
    note: "Par propio, no rojo: la deuda es un estado del negocio, no un error.",
  },
];

const TYPE_SCALE = [
  {
    token: "metric-xl",
    size: 56,
    tracking: "-0.028em",
    weight: 600,
    use: "Valuación principal del dashboard",
  },
  {
    token: "metric",
    size: 44,
    tracking: "-0.024em",
    weight: 600,
    use: "Números de valuación",
  },
  {
    token: "display",
    size: 34,
    tracking: "-0.02em",
    weight: 600,
    use: "Título de pantalla",
  },
  {
    token: "h1",
    size: 26,
    tracking: "-0.015em",
    weight: 600,
    use: "Encabezado de sección",
  },
  {
    token: "h2",
    size: 20,
    tracking: "-0.011em",
    weight: 600,
    use: "Título de card",
  },
  {
    token: "h3",
    size: 17,
    tracking: "-0.006em",
    weight: 600,
    use: "Subtítulo",
  },
  {
    token: "body",
    size: 15,
    tracking: "0",
    weight: 400,
    use: "Texto corriente",
  },
  {
    token: "body-sm",
    size: 13,
    tracking: "0.002em",
    weight: 400,
    use: "Celda de tabla",
  },
  {
    token: "caption",
    size: 12,
    tracking: "0.01em",
    weight: 500,
    use: "Metadato",
  },
  {
    token: "label",
    size: 11,
    tracking: "0.09em",
    weight: 600,
    use: "Label en mayúsculas",
  },
];

/* ---------------------------------------------------------------------- */

const card: CSSProperties = {
  background: "var(--background)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-lg)",
  boxShadow: "var(--elev-1)",
};

const label: CSSProperties = {
  fontSize: "var(--text-label)",
  letterSpacing: "var(--tracking-label)",
  lineHeight: "var(--leading-label)",
  fontWeight: 600,
  textTransform: "uppercase",
  color: "var(--text-muted)",
};

const mono: CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: "12px",
  fontVariantNumeric: "tabular-nums",
};

function Section({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{ marginBottom: "var(--space-16)" }}>
      <h2
        style={{
          fontSize: "var(--text-h1)",
          lineHeight: "var(--leading-h1)",
          letterSpacing: "var(--tracking-h1)",
          fontWeight: 600,
          marginBottom: lead ? "var(--space-2)" : "var(--space-6)",
        }}
      >
        {title}
      </h2>
      {lead ? (
        <p
          style={{
            color: "var(--text-secondary)",
            maxWidth: "62ch",
            marginBottom: "var(--space-6)",
          }}
        >
          {lead}
        </p>
      ) : null}
      {children}
    </section>
  );
}

function Ratio({
  fg,
  bg,
  kind = "text",
  caption,
}: {
  fg: string;
  bg: string;
  kind?: "text" | "large" | "object";
  caption: string;
}) {
  const value = contrast(fg, bg);
  const pass = grade(value, kind);
  return (
    <div
      style={{ display: "flex", alignItems: "baseline", gap: "var(--space-2)" }}
    >
      <span style={{ ...mono, color: "var(--text-primary)" }}>
        {value.toFixed(2)}:1
      </span>
      <span
        style={{
          ...label,
          color: pass === "AA" ? "var(--accent-text)" : "var(--text-muted)",
        }}
      >
        {pass}
      </span>
      <span
        style={{ fontSize: "var(--text-caption)", color: "var(--text-muted)" }}
      >
        {caption}
      </span>
    </div>
  );
}

type VentaDemo = (typeof VENTAS)[number];

const demoColumns: Column<VentaDemo>[] = [
  {
    key: "venta",
    header: "Venta",
    primary: true,
    cell: (v) => `${v.categoria} · ${formatDate(v.fecha)}`,
  },
  { key: "comprador", header: "Comprador", cell: (v) => v.comprador },
  {
    key: "cabezas",
    header: "Cabezas",
    numeric: true,
    cell: (v) => <span data-numeric>{formatHead(v.cabezas)}</span>,
  },
  {
    key: "kilos",
    header: "Kilos",
    numeric: true,
    cell: (v) => (
      <span data-numeric>
        {formatKg(v.kilos, { unit: false, decimals: 0 })}
      </span>
    ),
  },
  {
    key: "precio",
    header: "Precio",
    numeric: true,
    cell: (v) => <span data-numeric>{formatPricePerKg(v.precioPorKg)}</span>,
  },
  {
    key: "total",
    header: "Total",
    numeric: true,
    cell: (v) => <MoneyValue value={v.total} className="font-semibold" />,
  },
];

/**
 * El design system no pasa por el shell de la app, así que no hereda su moneda.
 * Se envuelve con una cotización fija: acá lo que importa es cómo se ve un
 * importe, no cuánto vale.
 */
/** Los importes de esta página se muestran en pesos, como el resto del sistema. */
const dinero = (valor: number) => formatMoneda(valor * 1525, "ARS");

export default function DesignSystemPage() {
  const pagina = (
    <main
      style={{
        maxWidth: "1120px",
        margin: "0 auto",
        padding: "var(--space-16) var(--space-6) var(--space-20)",
      }}
    >
      {/* -------------------------------------------------- encabezado */}
      <header style={{ marginBottom: "var(--space-16)" }}>
        <p style={{ ...label, marginBottom: "var(--space-3)" }}>
          FieldEquity · Fundaciones
        </p>
        <h1
          style={{
            fontSize: "var(--text-display)",
            lineHeight: "var(--leading-display)",
            letterSpacing: "var(--tracking-display)",
            fontWeight: 600,
            marginBottom: "var(--space-4)",
          }}
        >
          Design system
        </h1>
        <p style={{ color: "var(--text-secondary)", maxWidth: "62ch" }}>
          Chrome neutro, verde solo donde significa algo: acción, marca o dato
          de acento. Los ratios de contraste de esta página se calculan sobre
          los tokens en vivo — si un hex cambia, el número cambia con el.
        </p>
      </header>

      {/* -------------------------------------------------- números */}
      <Section
        title="Números"
        lead="Todo número va en tabular-nums. Los tamaños grandes llevan tracking negativo para que la masa del número no se abra."
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "var(--space-4)",
          }}
        >
          {[
            {
              label: "Valuación de hacienda",
              value: "USD 1.284.500",
              size: "var(--text-metric)",
              tracking: "var(--tracking-metric)",
              delta: "+4,2% vs. mes anterior",
              accent: true,
            },
            {
              label: "Existencia total",
              value: "1.847",
              unit: "cabezas",
              size: "var(--text-metric)",
              tracking: "var(--tracking-metric)",
            },
            {
              label: "Preñez",
              value: "88,4%",
              size: "var(--text-metric)",
              tracking: "var(--tracking-metric)",
            },
          ].map((m) => (
            <div key={m.label} style={{ ...card, padding: "var(--space-5)" }}>
              <p style={{ ...label, marginBottom: "var(--space-3)" }}>
                {m.label}
              </p>
              <p
                style={{
                  fontSize: m.size,
                  lineHeight: "var(--leading-metric)",
                  letterSpacing: m.tracking,
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                  color: "var(--text-primary)",
                }}
              >
                {m.value}
              </p>
              {m.unit ? (
                <p
                  style={{
                    fontSize: "var(--text-body-sm)",
                    color: "var(--text-muted)",
                    marginTop: "var(--space-1)",
                  }}
                >
                  {m.unit}
                </p>
              ) : null}
              {m.delta ? (
                <p
                  style={{
                    fontSize: "var(--text-body-sm)",
                    color: "var(--accent-text)",
                    fontVariantNumeric: "tabular-nums",
                    marginTop: "var(--space-2)",
                  }}
                >
                  {m.delta}
                </p>
              ) : null}
            </div>
          ))}
        </div>

        <div
          style={{
            ...card,
            padding: "var(--space-6)",
            marginTop: "var(--space-4)",
            background: "var(--accent-deep)",
            border: "none",
          }}
        >
          <p
            style={{
              ...label,
              color: "var(--accent-soft)",
              marginBottom: "var(--space-3)",
            }}
          >
            Patrimonio bajo gestion
          </p>
          <p
            style={{
              fontSize: "var(--text-metric-xl)",
              lineHeight: "var(--leading-metric-xl)",
              letterSpacing: "var(--tracking-metric-xl)",
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
              color: "var(--background)",
            }}
          >
            USD 1.284.500
          </p>
          <p
            style={{
              fontSize: "var(--text-body-sm)",
              color: "var(--accent-soft)",
              marginTop: "var(--space-2)",
            }}
          >
            56px · tracking -0.028em · única superficie oscura del sistema
          </p>
        </div>
      </Section>

      {/* -------------------------------------------------- base neutra */}
      <Section
        title="Base neutra"
        lead="En toda la familia el canal G va arriba y el B abajo (G > R > B). Ese tinte verde es lo que hace que el gris pertenezca al verde de marca en vez de flotar al lado."
      >
        <div style={{ ...card, overflow: "hidden" }}>
          {NEUTRALS.map((c, i) => (
            <div
              key={c.token}
              style={{
                display: "grid",
                gridTemplateColumns: "64px 1fr",
                gap: "var(--space-4)",
                padding: "var(--space-4) var(--space-5)",
                borderTop: i === 0 ? "none" : "1px solid var(--border)",
                alignItems: "start",
              }}
            >
              <div
                style={{
                  height: "56px",
                  borderRadius: "var(--radius-sm)",
                  background: c.hex,
                  border: "1px solid var(--border-strong)",
                }}
              />
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: "var(--space-3)",
                    flexWrap: "wrap",
                  }}
                >
                  <code style={{ ...mono, fontSize: "13px", fontWeight: 600 }}>
                    {c.token}
                  </code>
                  <code style={{ ...mono, color: "var(--text-secondary)" }}>
                    {c.hex}
                  </code>
                  {c.fixed ? (
                    <span style={{ ...label, color: "var(--text-muted)" }}>
                      fijo
                    </span>
                  ) : (
                    <span style={{ ...label, color: "var(--accent-text)" }}>
                      completado
                    </span>
                  )}
                </div>
                <p
                  style={{
                    fontSize: "var(--text-body-sm)",
                    color: "var(--text-secondary)",
                    marginTop: "var(--space-1)",
                  }}
                >
                  {c.role}
                </p>
                <div
                  style={{
                    display: "flex",
                    gap: "var(--space-6)",
                    flexWrap: "wrap",
                    marginTop: "var(--space-2)",
                  }}
                >
                  <Ratio
                    fg={c.hex}
                    bg={BACKGROUND}
                    kind={c.token.includes("border") ? "object" : "text"}
                    caption="sobre --background"
                  />
                  <Ratio
                    fg={c.hex}
                    bg={SURFACE}
                    kind={c.token.includes("border") ? "object" : "text"}
                    caption="sobre --surface"
                  />
                </div>
                {c.why ? (
                  <p
                    style={{
                      fontSize: "var(--text-caption)",
                      color: "var(--text-muted)",
                      marginTop: "var(--space-2)",
                      maxWidth: "70ch",
                    }}
                  >
                    {c.why}
                  </p>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* -------------------------------------------------- acento */}
      <Section
        title="Acento verde"
        lead="Tres niveles con roles fijos. accent-soft es el relleno de acción primaria y nunca color de texto: sobre el fondo de la app da 1.48:1."
      >
        <div style={{ ...card, overflow: "hidden" }}>
          {ACCENTS.map((c, i) => {
            const onBg = contrast(c.hex, BACKGROUND);
            const isFill = c.token === "--accent-soft";
            return (
              <div
                key={c.token}
                style={{
                  display: "grid",
                  gridTemplateColumns: "64px 1fr",
                  gap: "var(--space-4)",
                  padding: "var(--space-4) var(--space-5)",
                  borderTop: i === 0 ? "none" : "1px solid var(--border)",
                  alignItems: "start",
                }}
              >
                <div
                  style={{
                    height: "56px",
                    borderRadius: "var(--radius-sm)",
                    background: c.hex,
                    border: "1px solid var(--border)",
                  }}
                />
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: "var(--space-3)",
                      flexWrap: "wrap",
                    }}
                  >
                    <code
                      style={{ ...mono, fontSize: "13px", fontWeight: 600 }}
                    >
                      {c.token}
                    </code>
                    <code style={{ ...mono, color: "var(--text-secondary)" }}>
                      {c.hex}
                    </code>
                  </div>
                  <p
                    style={{
                      fontSize: "var(--text-body-sm)",
                      color: "var(--text-secondary)",
                      marginTop: "var(--space-1)",
                    }}
                  >
                    {c.role}
                  </p>
                  <div style={{ marginTop: "var(--space-2)" }}>
                    {isFill ? (
                      <Ratio
                        fg="#052f1b"
                        bg={c.hex}
                        caption="--accent-deep encima (el par obligatorio)"
                      />
                    ) : (
                      <Ratio
                        fg={c.hex}
                        bg={BACKGROUND}
                        kind={onBg < 3 ? "object" : "text"}
                        caption="como texto sobre --background"
                      />
                    )}
                  </div>
                  {isFill ? (
                    <p
                      style={{
                        fontSize: "var(--text-caption)",
                        color: "var(--danger-text)",
                        marginTop: "var(--space-2)",
                      }}
                    >
                      Como texto sobre --background daria{" "}
                      {ratio(c.hex, BACKGROUND)} — por eso es solo relleno.
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            gap: "var(--space-3)",
            marginTop: "var(--space-4)",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <button
            type="button"
            style={{
              background: "var(--accent-soft)",
              color: "var(--accent-deep)",
              border: "none",
              borderRadius: "var(--radius-md)",
              padding: "var(--space-3) var(--space-5)",
              fontSize: "var(--text-body)",
              fontWeight: 600,
              minHeight: "44px",
              cursor: "pointer",
            }}
          >
            Registrar movimiento
          </button>
          <button
            type="button"
            style={{
              background: "var(--background)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--radius-md)",
              padding: "var(--space-3) var(--space-5)",
              fontSize: "var(--text-body)",
              fontWeight: 500,
              minHeight: "44px",
              cursor: "pointer",
            }}
          >
            Cancelar
          </button>
          <a
            href="#"
            style={{
              color: "var(--accent-text)",
              fontSize: "var(--text-body)",
              fontWeight: 500,
            }}
          >
            Ver detalle del lote
          </a>
        </div>
      </Section>

      {/* -------------------------------------------------- semánticos */}
      <Section
        title="Roles semánticos"
        lead="Un par fondo + texto por rol. debt tiene el suyo porque la cobranza vencida es un estado del negocio que aparece seguido, no un error."
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "var(--space-4)",
          }}
        >
          {SEMANTIC.map((s) => (
            <div key={s.name} style={{ ...card, padding: "var(--space-5)" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  marginBottom: "var(--space-3)",
                }}
              >
                <code style={{ ...mono, fontSize: "13px", fontWeight: 600 }}>
                  {s.name}
                </code>
                <span style={{ ...mono, color: "var(--text-muted)" }}>
                  {ratio(s.text, s.bg)}
                </span>
              </div>
              <div
                style={{
                  background: s.bg,
                  color: s.text,
                  borderRadius: "var(--radius-sm)",
                  padding: "var(--space-3) var(--space-4)",
                  fontSize: "var(--text-body-sm)",
                  fontWeight: 500,
                }}
              >
                {s.sample}
              </div>
              <div
                style={{
                  display: "flex",
                  gap: "var(--space-4)",
                  marginTop: "var(--space-3)",
                }}
              >
                <code style={{ ...mono, color: "var(--text-muted)" }}>
                  bg {s.bg}
                </code>
                <code style={{ ...mono, color: "var(--text-muted)" }}>
                  text {s.text}
                </code>
              </div>
              {s.note ? (
                <p
                  style={{
                    fontSize: "var(--text-caption)",
                    color: "var(--text-muted)",
                    marginTop: "var(--space-2)",
                  }}
                >
                  {s.note}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </Section>

      {/* -------------------------------------------------- tipografia */}
      <Section
        title="Escala tipografica"
        lead="Switzer variable, una sola familia. La jerarquía sale de peso, tamaño y tracking — no de una segunda tipografia."
      >
        <div style={{ ...card, overflow: "hidden" }}>
          {TYPE_SCALE.map((t, i) => (
            <div
              key={t.token}
              style={{
                padding: "var(--space-5)",
                borderTop: i === 0 ? "none" : "1px solid var(--border)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  gap: "var(--space-4)",
                  flexWrap: "wrap",
                  marginBottom: "var(--space-2)",
                }}
              >
                <code style={{ ...mono, fontWeight: 600 }}>
                  --text-{t.token}
                </code>
                <code style={{ ...mono, color: "var(--text-muted)" }}>
                  {t.size}px · {t.weight} · tracking {t.tracking}
                </code>
                <span
                  style={{
                    fontSize: "var(--text-caption)",
                    color: "var(--text-muted)",
                  }}
                >
                  {t.use}
                </span>
              </div>
              <p
                style={{
                  fontSize: `${t.size}px`,
                  letterSpacing: t.tracking,
                  fontWeight: t.weight,
                  lineHeight: t.size >= 34 ? 1.05 : 1.3,
                  fontVariantNumeric: "tabular-nums",
                  textTransform: t.token === "label" ? "uppercase" : "none",
                }}
              >
                {t.size >= 26
                  ? "USD 1.284.500"
                  : "1.847 cabezas · 88,4% preñez"}
              </p>
            </div>
          ))}
        </div>
      </Section>

      {/* -------------------------------------------------- forma */}
      <Section
        title="Forma"
        lead="Radios, elevación y espaciado. Exactamente dos niveles de sombra: si todo flota, nada flota."
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "var(--space-4)",
          }}
        >
          <div style={{ ...card, padding: "var(--space-5)" }}>
            <p style={{ ...label, marginBottom: "var(--space-4)" }}>Radios</p>
            <div style={{ display: "grid", gap: "var(--space-3)" }}>
              {[
                ["--radius-xs", "4px"],
                ["--radius-sm", "6px"],
                ["--radius-md", "8px"],
                ["--radius-lg", "12px — cards"],
                ["--radius-pill", "999px"],
              ].map(([tok, val]) => (
                <div
                  key={tok}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--space-3)",
                  }}
                >
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      background: "var(--surface)",
                      border: "1px solid var(--border-strong)",
                      borderRadius: `var(${tok})`,
                      flex: "none",
                    }}
                  />
                  <code style={{ ...mono }}>{tok}</code>
                  <span
                    style={{
                      fontSize: "var(--text-caption)",
                      color: "var(--text-muted)",
                    }}
                  >
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ ...card, padding: "var(--space-5)" }}>
            <p style={{ ...label, marginBottom: "var(--space-4)" }}>
              Elevación
            </p>
            <div style={{ display: "grid", gap: "var(--space-5)" }}>
              {[
                ["--elev-1", "Cards, filas, inputs"],
                ["--elev-2", "Popovers, hojas modales"],
              ].map(([tok, use]) => (
                <div key={tok}>
                  <div
                    style={{
                      height: "64px",
                      background: "var(--background)",
                      borderRadius: "var(--radius-lg)",
                      boxShadow: `var(${tok})`,
                      marginBottom: "var(--space-2)",
                    }}
                  />
                  <code style={{ ...mono }}>{tok}</code>
                  <span
                    style={{
                      fontSize: "var(--text-caption)",
                      color: "var(--text-muted)",
                      marginLeft: "var(--space-2)",
                    }}
                  >
                    {use}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ ...card, padding: "var(--space-5)" }}>
            <p style={{ ...label, marginBottom: "var(--space-4)" }}>
              Espaciado · base 4px
            </p>
            <div style={{ display: "grid", gap: "var(--space-2)" }}>
              {["1", "2", "3", "4", "5", "6", "8", "10", "12", "16"].map(
                (n) => (
                  <div
                    key={n}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--space-3)",
                    }}
                  >
                    <div
                      style={{
                        width: `var(--space-${n})`,
                        height: "12px",
                        background: "var(--accent-soft)",
                        flex: "none",
                      }}
                    />
                    <code style={{ ...mono, color: "var(--text-muted)" }}>
                      --space-{n}
                    </code>
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      </Section>

      {/* ================================================== PRIMITIVOS */}

      <div
        style={{
          borderTop: "1px solid var(--border-strong)",
          paddingTop: "var(--space-10)",
          marginBottom: "var(--space-12)",
        }}
      >
        <p style={{ ...label, marginBottom: "var(--space-3)" }}>
          Segunda parte
        </p>
        <h2
          style={{
            fontSize: "var(--text-display)",
            lineHeight: "var(--leading-display)",
            letterSpacing: "var(--tracking-display)",
            fontWeight: 600,
            marginBottom: "var(--space-4)",
          }}
        >
          Primitivos
        </h2>
        <p style={{ color: "var(--text-secondary)", maxWidth: "62ch" }}>
          Los componentes que se repiten en toda la app, con datos reales de La
          Media Luna. Sin lógica: todo sale de{" "}
          <code style={{ ...mono }}>lib/fixtures.ts</code>. El shell navegable
          está en{" "}
          <a
            href="/dashboard"
            style={{ color: "var(--accent-text)", fontWeight: 500 }}
          >
            /dashboard
          </a>
          .
        </p>
      </div>

      <Section
        title="StatStrip"
        lead="Una franja continua con un solo borde externo y hairlines adentro. Reemplaza a la grilla de tarjetas: seis cards con borde, radio y sombra propios compiten entre sí y no dejan leer ninguna. El período vive arriba, en el selector, no repetido por celda."
      >
        <div style={{ marginBottom: "var(--space-4)" }}>
          <PeriodSelector
            desde={new Date(2026, 7, 1)}
            hasta={new Date(2026, 7, 31)}
          />
        </div>
        <StatStrip>
          <StatHero
            label="Patrimonio bajo gestión"
            value={dinero(RESUMEN.valuacion)}
            delta={RESUMEN.valuacionDelta}
          />
          <StatRow cols={4}>
            <Stat
              label="Ingresos"
              value={dinero(RESUMEN.ingresos)}
              delta={RESUMEN.ingresosDelta}
            />
            <Stat
              label="Gastos"
              value={dinero(RESUMEN.gastos)}
              delta={RESUMEN.gastosDelta}
              deltaInverted
            />
            <Stat
              label="Existencia"
              value={formatHead(RESUMEN.cabezas)}
              delta={RESUMEN.cabezasDelta}
              unit="cabezas"
            />
            <Stat
              tone="debt"
              label="Cobranza vencida"
              value={dinero(RESUMEN.cobranzaVencida)}
              unit="47 días"
            />
          </StatRow>
        </StatStrip>
        <p
          style={{
            fontSize: "var(--text-caption)",
            color: "var(--text-muted)",
            marginTop: "var(--space-3)",
            maxWidth: "70ch",
          }}
        >
          Gastos lleva <code style={{ ...mono }}>deltaInverted</code>: subir es
          malo, así que el +11,6% va en rojo. Un gasto que crece pintado de
          verde le miente a quien lee. El tono{" "}
          <code style={{ ...mono }}>debt</code> usa el par de cobranza vencida,
          no danger: es un estado del negocio.
        </p>
      </Section>

      <Section
        title="Estado escaso de las series"
        lead="Las operaciones se cargan una vez por mes. Con dos puntos, un gráfico de línea dibuja una tendencia que no existe: dos números cualesquiera forman una recta y esa recta se lee como “viene subiendo”. Por debajo de tres meses se muestra la comparación desnuda."
      >
        <div
          style={{
            display: "grid",
            gap: "var(--space-5)",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          }}
        >
          <SerieOComparacion
            titulo="Con 8 meses — gráfico"
            serie={HISTORIA_MENSUAL}
            valor={(p) => p.patrimonio}
            formato={dinero}
            etiquetas={{
              actual: RESUMEN.periodo,
              anterior: RESUMEN.periodoAnterior,
            }}
          >
            <PatrimonioChart serie={HISTORIA_MENSUAL} />
          </SerieOComparacion>

          <SerieOComparacion
            titulo="Con 2 meses — comparación"
            serie={HISTORIA_ESCASA}
            valor={(p) => p.patrimonio}
            formato={dinero}
            etiquetas={{
              actual: RESUMEN.periodo,
              anterior: RESUMEN.periodoAnterior,
            }}
          >
            <PatrimonioChart serie={HISTORIA_ESCASA} />
          </SerieOComparacion>
        </div>
      </Section>

      <Section
        title="MoneyValue y HeadCount"
        lead="Un solo formateador de plata para toda la app, y la misma disciplina para cabezas y kilos. es-AR: punto de miles, coma decimal."
      >
        <div style={{ ...card, padding: "var(--space-5)" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <tbody>
              {[
                ["Valuación del rodeo", <MoneyValue key="a" value={1284500} />],
                [
                  "Venta con centavos",
                  <MoneyValue key="b" value={38455.5} decimals={2} />,
                ],
                [
                  "Variación positiva",
                  <MoneyValue key="c" value={12400} tone="positive" signed />,
                ],
                [
                  "Saldo vencido",
                  <MoneyValue key="d" value={84300} tone="debt" />,
                ],
                [
                  "Resultado negativo",
                  <MoneyValue key="e" value={-6400} tone="negative" />,
                ],
                ["Rodeo completo", <HeadCount key="f" head={1847} />],
                ["Lote con peso", <HeadCount key="g" head={42} kg={17640} />],
                ["Una sola", <HeadCount key="h" head={1} kg={431.2} />],
              ].map(([name, node], i) => (
                <tr key={i}>
                  <td
                    style={{
                      padding: "var(--space-2) 0",
                      borderBottom: "1px solid var(--border)",
                      color: "var(--text-secondary)",
                      fontSize: "var(--text-body-sm)",
                    }}
                  >
                    {name}
                  </td>
                  <td
                    style={{
                      padding: "var(--space-2) 0",
                      borderBottom: "1px solid var(--border)",
                      textAlign: "right",
                      fontSize: "var(--text-body)",
                    }}
                  >
                    {node}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        title="DataTable"
        lead="Una definición de columnas, dos formas de leerla. Achicá la ventana abajo de 768px: la tabla se convierte en bloques apilados. Nunca hay scroll horizontal — una cifra fuera de pantalla no avisa que está ahí."
      >
        <div style={{ ...card, padding: "var(--space-5)" }}>
          <DataTable
            columns={demoColumns}
            rows={[...VENTAS]}
            rowKey={(v) => `${v.fecha}-${v.categoria}`}
          />
        </div>
      </Section>

      <Section
        title="EmptyState"
        lead="Una invitación a cargar algo, no una disculpa. Nunca 'no hay datos': eso describe al sistema, no le dice a la persona qué puede hacer."
      >
        <EmptyState
          icon={RiPriceTag3Line}
          title="Cargá el primer precio de referencia"
          hint="Con el precio de mercado por categoría, el dashboard puede comparar lo que valés contra lo que estás realizando en cada venta."
          action={<Button size="field">Cargar precio</Button>}
        />
      </Section>

      <Section
        title="Button e Input"
        lead="Envuelven shadcn sin modificarlo. El original de base-sera es uppercase a 12px con radio 0; acá pasa a sentence case a 15px con radio 8px, porque quien más aprieta botones es quien menos tecnología maneja."
      >
        <div style={{ ...card, padding: "var(--space-5)" }}>
          <p style={{ ...label, marginBottom: "var(--space-4)" }}>
            Tamaños y variantes
          </p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "var(--space-3)",
              alignItems: "center",
              marginBottom: "var(--space-6)",
            }}
          >
            <Button size="field">Registrar venta</Button>
            <Button>Guardar</Button>
            <Button size="sm">Editar</Button>
            <Button variant="outline">Cancelar</Button>
            <Button variant="ghost">Ver detalle</Button>
            <Button variant="destructive">Eliminar</Button>
          </div>
          <p
            style={{
              fontSize: "var(--text-caption)",
              color: "var(--text-muted)",
              marginBottom: "var(--space-6)",
            }}
          >
            <code style={{ ...mono }}>size=&quot;field&quot;</code> mide 56px:
            es el que va en mobile y en cualquier acción de carga.
          </p>

          <p style={{ ...label, marginBottom: "var(--space-4)" }}>Campos</p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "var(--space-5)",
            }}
          >
            <Field
              label="Cabezas"
              htmlFor="ds-cabezas"
              hint="Solo números enteros"
            >
              <Input id="ds-cabezas" inputMode="numeric" defaultValue="42" />
            </Field>
            <Field label="Comprador" htmlFor="ds-comprador">
              <Input
                id="ds-comprador"
                placeholder="Frigorífico, consignataria…"
              />
            </Field>
            <Field
              label="Precio por kilo"
              htmlFor="ds-precio"
              error="El precio no puede ser cero"
            >
              <Input id="ds-precio" inputMode="decimal" defaultValue="0" />
            </Field>
          </div>
        </div>
      </Section>

      <footer
        style={{
          borderTop: "1px solid var(--border)",
          paddingTop: "var(--space-6)",
          color: "var(--text-muted)",
          fontSize: "var(--text-body-sm)",
        }}
      >
        Fundaciones únicamente. Sin pantallas todavía.
      </footer>
    </main>
  );

  return (
    <MonedaProvider
      inicial="ARS"
      tipoCambio={1525}
      fechaTipoCambio="2026-08-24"
    >
      {pagina}
    </MonedaProvider>
  );
}
