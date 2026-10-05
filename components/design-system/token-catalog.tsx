"use client";

import { useEffect, useState } from "react";

const GRUPOS = [
  { titulo: "Superficies y texto", tokens: [
    ["canvas", "Fondo de la aplicación"], ["background", "Tarjetas y contenido"],
    ["surface", "Controles y agrupaciones"], ["surface-hover", "Fila bajo el cursor"],
    ["surface-selected", "Elemento seleccionado"], ["text-primary", "Títulos y cifras"],
    ["text-secondary", "Texto de apoyo"], ["text-muted", "Metadatos y placeholders"],
    ["border", "Contorno de panel"], ["border-subtle", "Divisiones internas"],
    ["control-border", "Contorno de control"],
  ] },
  { titulo: "Marca y estados", tokens: [
    ["accent-deep", "Superficie de énfasis"], ["accent-text", "Enlaces y acciones"],
    ["accent-soft", "Acción primaria"], ["accent-hover", "Acción bajo el cursor"],
    ["accent-tint", "Énfasis suave"], ["info-bg", "Información"],
    ["success-bg", "Confirmación"], ["warning-bg", "Requiere revisión"],
    ["danger-bg", "Error"], ["debt-bg", "Cobranza demorada"],
  ] },
  { titulo: "Series financieras", tokens: [
    ["serie-campos", "Campos"], ["serie-hacienda", "Hacienda"],
    ["serie-liquidez", "Caja y bancos"], ["serie-cobros", "Cobros pendientes"],
    ["serie-total", "Total o referencia"],
  ] },
] as const;

const PARES = [
  ["Texto principal", "text-primary", "background", 4.5],
  ["Texto de apoyo", "text-secondary", "canvas", 4.5],
  ["Metadatos", "text-muted", "surface", 4.5],
  ["Botón primario", "accent-deep", "accent-soft", 4.5],
  ["Enlace", "accent-text", "background", 4.5],
  ["Control", "control-border", "background", 3],
  ["Información", "info-text", "info-bg", 4.5],
  ["Confirmación", "success-text", "success-bg", 4.5],
  ["Advertencia", "warning-text", "warning-bg", 4.5],
  ["Error", "danger-text", "danger-bg", 4.5],
  ["Deuda", "debt-text", "debt-bg", 4.5],
  ["Texto sobre oscuro", "on-dark-muted", "accent-deep", 4.5],
  ["Campos en gráfico", "serie-campos", "background", 3],
  ["Hacienda en gráfico", "serie-hacienda", "background", 3],
  ["Campos / hacienda", "serie-hacienda", "serie-campos", 3],
  ["Liquidez en gráfico", "serie-liquidez", "background", 3],
] as const;

const TIPOGRAFIA = [
  ["metric-xl", "Cifra principal", "USD 1.169.000"],
  ["metric", "Cifra secundaria", "USD 364.311"],
  ["display", "Título de pantalla", "Situación de la inversión"],
  ["h1", "Título de sección", "Evolución del patrimonio"],
  ["h2", "Encabezado", "Próximos cobros"],
  ["h3", "Título de panel", "Composición actual"],
  ["body", "Texto de lectura", "El valor se calcula con los datos informados."],
  ["body-sm", "Tabla y control", "Novillos · 42 cabezas"],
  ["caption", "Metadato", "Último conteo informado"],
  ["label", "Rótulo breve", "Ejercicio 2025/26"],
] as const;
const FORMAS = [["xs", "Detalle"], ["sm", "Badge"], ["md", "Control"], ["lg", "Tarjeta"], ["xl", "Diálogo"], ["pill", "Píldora"]] as const;
const MEDIDAS = ["control-sm", "control-md", "control-lg", "control-touch", "panel-padding", "section-gap", "duration-fast", "duration-normal", "duration-slow"] as const;

function luminancia(hex: string) {
  const entrada = hex.trim().replace("#", "");
  const limpio = entrada.length === 3 ? entrada.split("").map((c) => c + c).join("") : entrada;
  if (!/^[a-f\d]{6}$/i.test(limpio)) return NaN;
  const canales = [0, 2, 4].map((i) => {
    const s = parseInt(limpio.slice(i, i + 2), 16) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return canales[0] * 0.2126 + canales[1] * 0.7152 + canales[2] * 0.0722;
}

export function TokenCatalog() {
  const [valores, setValores] = useState<Record<string, string>>({});
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const styles = getComputedStyle(document.documentElement);
      const nombres = new Set([
        ...GRUPOS.flatMap((g) => g.tokens.map(([token]) => token)),
        ...PARES.flatMap(([, fg, bg]) => [fg, bg]),
        ...TIPOGRAFIA.map(([token]) => `text-${token}`),
        ...FORMAS.map(([token]) => `radius-${token}`),
        ...MEDIDAS,
        ...[1, 2, 3, 4, 5, 6, 8].map((n) => `space-${n}`),
      ]);
      setValores(Object.fromEntries([...nombres].map((token) => [token, styles.getPropertyValue(`--${token}`).trim()])));
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="space-y-8">
      {GRUPOS.map((grupo) => (
        <div key={grupo.titulo}>
          <h3 className="text-h3 mb-3 font-semibold">{grupo.titulo}</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {grupo.tokens.map(([token, rol]) => (
              <article key={token} className="border-border bg-card overflow-hidden rounded-lg border">
                <div className="border-border-subtle h-16 border-b" style={{ backgroundColor: `var(--${token})` }} />
                <div className="p-3">
                  <code className="text-caption block font-mono">--{token}</code>
                  <p className="text-caption text-text-muted mt-1">{rol}</p>
                  <p className="text-caption text-text-secondary mt-2 font-mono tabular-nums">{valores[token] || "Cargando valor…"}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      ))}
      <div>
        <h3 className="text-h3 mb-3 font-semibold">Contraste de las combinaciones</h3>
        <p className="text-body-sm text-text-secondary mb-4">Los valores se leen del CSS cargado. Texto normal: mínimo 4,5:1. Líneas y controles: mínimo 3:1.</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {PARES.map(([nombre, fg, bg, minimo]) => {
            const a = luminancia(valores[fg] ?? "");
            const b = luminancia(valores[bg] ?? "");
            const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            const listo = Number.isFinite(ratio);
            return (
              <div key={nombre} data-contrast-pair={nombre} className="border-border flex items-center justify-between gap-3 rounded-md border px-3 py-3" style={{ color: minimo === 3 ? "var(--text-primary)" : `var(--${fg})`, backgroundColor: `var(--${bg})`, ...(minimo === 3 ? { borderLeftColor: `var(--${fg})`, borderLeftWidth: 3 } : {}) }}>
                <span className="text-caption font-medium">{nombre}</span>
                <span className="text-caption whitespace-nowrap font-mono tabular-nums">{listo ? `${ratio.toFixed(2)}:1 ${ratio >= minimo ? "AA" : "Revisar"}` : "Calculando…"}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div>
        <h3 className="text-h3 mb-3 font-semibold">Escala tipográfica</h3>
        <div className="border-border bg-card divide-border-subtle divide-y overflow-hidden rounded-lg border">
          {TIPOGRAFIA.map(([token, uso, muestra]) => (
            <div key={token} className="grid gap-3 px-5 py-4 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center">
              <div><code className="text-caption font-mono">--text-{token} · {valores[`text-${token}`] || "…"}</code><p className="text-caption text-text-muted mt-1">{uso}</p></div>
              <p className="break-words" data-numeric style={{ fontSize: `var(--text-${token})`, lineHeight: `var(--leading-${token})`, letterSpacing: `var(--tracking-${token})`, fontWeight: ["metric-xl", "metric", "display", "h1", "h2", "h3"].includes(token) ? 600 : 400 }}>{muestra}</p>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h3 className="text-h3 mb-3 font-semibold">Forma y ritmo</h3>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {FORMAS.map(([token, uso]) => <div key={token} className="border-border bg-card border p-4" style={{ borderRadius: `var(--radius-${token})` }}><p className="text-body-sm font-medium">{uso}</p><code className="text-caption text-text-muted mt-2 block font-mono">--radius-{token}</code><p className="text-caption mt-1 tabular-nums">{valores[`radius-${token}`] || "…"}</p></div>)}
        </div>
        <div className="border-border bg-card mt-4 rounded-lg border p-5">
          <p className="text-body-sm mb-4 font-medium">Espaciado · múltiplos de 4 px</p>
          <div className="flex flex-wrap items-end gap-6">{[1, 2, 3, 4, 5, 6, 8].map((n) => <div key={n}><div className="bg-accent-text rounded-xs" style={{ width: `var(--space-${n})`, height: `var(--space-${n})` }} /><code className="text-caption text-text-muted mt-2 block font-mono">{valores[`space-${n}`] || "…"}</code></div>)}</div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">{MEDIDAS.map((token) => <div key={token} className="border-border bg-card flex justify-between gap-2 rounded-md border px-3 py-2"><code className="text-caption font-mono">--{token}</code><span className="text-caption text-text-muted tabular-nums">{valores[token] || "…"}</span></div>)}</div>
      </div>
    </div>
  );
}
