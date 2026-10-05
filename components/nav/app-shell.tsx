import type { ReactNode } from "react";
import { cookies } from "next/headers";

import { MonedaProvider } from "@/components/moneda/moneda-provider";
import { COOKIE_MONEDA, esMoneda, type Moneda } from "@/lib/moneda";

import { crearClienteServidor, sesionActual } from "@/lib/supabase/servidor";
import { tipoCambioVigente } from "@/lib/tipo-cambio";
import { SidebarNav } from "./sidebar-nav";
import { MobileTopbar } from "./mobile-topbar";
import { traerNotificaciones } from "@/lib/datos/notificaciones";
import { ejercicioActual } from "@/lib/datos/ejercicio-elegido";
import { Topbar } from "./topbar";
import { AreaHeader } from "./area-header";

/**
 * Dos superficies con un trabajo cada una.
 *
 * Desde `lg` manda el sidebar de panel: es la superficie de CARGA del
 * Administrador, con la pantalla grande como ventaja. Arriba del contenido va
 * el navbar, que dice en qué área estás y pliega el sidebar cuando la tabla
 * necesita el ancho.
 *
 * Abajo de `lg` queda la navegación mínima de lectura del Inversor. No hay
 * barra inferior ni botón de carga: el celular no carga datos.
 *
 * El shell mide exactamente 100dvh y no desborda: el scroll pasa dentro de la
 * columna de contenido. Así el sidebar no se va hacia arriba al bajar por una
 * tabla larga, que es justo cuando más se necesita poder cambiar de área.
 */
export async function AppShell({ children }: { children: ReactNode }) {
  // Quién está adentro sale de la sesión, no de un fixture: el sidebar decía
  // el mismo nombre para cualquiera que entrara.
  const { user, nombre } = await sesionActual();

  // La cotización sale de la base, no de un fixture: toda cifra en dólares de
  // cualquier pantalla se convirtió con ella.
  const supabase = await crearClienteServidor();
  const tipoCambio = await tipoCambioVigente(supabase);

  // La moneda elegida viaja en cookie para que el HTML del servidor salga ya en
  // la moneda correcta: si se decidiera en el cliente, cada carga mostraría un
  // parpadeo de dólares a pesos.
  const moneda: Moneda = esMoneda((await cookies()).get(COOKIE_MONEDA)?.value);

  // Quién está adentro: en desktop va a la derecha del navbar, en mobile al
  // pie del menú. El rol no se muestra; no le dice nada a quien lo lee.
  // Las notificaciones se calculan en cada carga: salen de las cuotas y el
  // calendario, así que no pueden quedar desfasadas de esas pantallas.
  const notificaciones = await traerNotificaciones(user?.id ?? null);

  // El ejercicio se elige desde el navbar: filtra toda la app.
  const { ejercicios, elegido } = await ejercicioActual();
  const selectorEjercicio = {
    ejercicios: ejercicios.map((e) => ({
      etiqueta: e.etiqueta,
      desde: e.desde,
      hasta: e.hasta,
      cerrado: Boolean(e.cerradoAl),
    })),
    elegido: elegido?.etiqueta ?? null,
  };

  const usuario = {
    // Sin nombre en el perfil, el mail alcanza para saber con qué cuenta
    // estás; "Usuario" no le sirve a nadie.
    nombre: nombre ?? user?.email ?? "Sin sesión",
  };

  return (
    <MonedaProvider
      inicial={moneda}
      tipoCambio={tipoCambio?.valor ?? null}
      fechaTipoCambio={tipoCambio?.fecha ?? null}
    >
      {/* Al imprimir queda solo el contenido: la navegación no tiene sentido
          en papel y el alto fijo cortaría la hoja en la primera pantalla. */}
      <div className="flex h-dvh overflow-hidden print:block print:h-auto print:overflow-visible">
        <div className="contents print:hidden">
          <SidebarNav />
        </div>

        {/* La única región que scrollea. El sidebar y la barra de mobile quedan
          quietos; se mueve el contenido. */}
        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto print:overflow-visible">
          <div className="contents print:hidden">
            <MobileTopbar
              usuario={usuario}
              notificaciones={notificaciones}
              ejercicio={selectorEjercicio}
            />
            <Topbar
              tipoCambio={tipoCambio}
              usuario={usuario}
              notificaciones={notificaciones}
              ejercicio={selectorEjercicio}
            />
          </div>
          <main className="bg-canvas flex-1 px-[var(--page-gutter)] pt-5 pb-14 lg:pt-6 print:bg-background print:p-0">
            <div className="print:hidden">
              <AreaHeader />
            </div>
            {children}
          </main>
        </div>
      </div>
    </MonedaProvider>
  );
}
