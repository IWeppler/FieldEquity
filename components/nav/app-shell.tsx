import type { ReactNode } from "react";

import { SidebarNav } from "./sidebar-nav";
import { MobileTopbar } from "./mobile-topbar";

/**
 * Dos superficies con un trabajo cada una.
 *
 * Desde `lg` manda el sidebar de panel: es la superficie de CARGA del
 * Administrador, con la pantalla grande como ventaja.
 *
 * Abajo de `lg` queda la navegación mínima de lectura del Inversor. No hay
 * barra inferior ni botón de carga: el celular no carga datos.
 *
 * El shell mide exactamente 100dvh y no desborda: el scroll pasa dentro de la
 * columna de contenido. Así el sidebar no se va hacia arriba al bajar por una
 * tabla larga, que es justo cuando más se necesita poder cambiar de área.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh overflow-hidden">
      <SidebarNav />

      {/* La única región que scrollea. El sidebar y la barra de mobile quedan
          quietos; se mueve el contenido. */}
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <MobileTopbar />
        <main className="flex-1 px-4 pt-5 pb-14 lg:px-10 lg:pt-10">
          {children}
        </main>
      </div>
    </div>
  );
}
