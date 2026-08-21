import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { cn } from "@/lib/utils";

// Switzer (Fontshare, variable). Se sirve local en vez de por CDN: el
// Administrador entra con poca senal y una fuente que tarda deja la pantalla
// en blanco o salta de tipografia a mitad de carga.
const switzer = localFont({
  src: "./fonts/Switzer-Variable.woff2",
  variable: "--font-switzer",
  weight: "100 900",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  title: "FieldEquity",
  description: "Gestion patrimonial de La Media Luna",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={cn("h-full", "antialiased", switzer.variable)}>
      {/* h-dvh + overflow-hidden: el documento NO scrollea. El scroll vive
          adentro, en la columna de contenido, para que el sidebar quede fijo. */}
      <body className="h-dvh overflow-hidden">{children}</body>
    </html>
  );
}
