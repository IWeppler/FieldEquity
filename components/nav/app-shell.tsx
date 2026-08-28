import type { ReactNode } from "react";
import { cookies } from "next/headers";

import { MonedaProvider } from "@/components/moneda/moneda-provider";
import { COOKIE_MONEDA, esMoneda, type Moneda } from "@/lib/moneda";

import { rotularRol } from "@/lib/roles";
import { crearClienteServidor, sesionActual } from "@/lib/supabase/servidor";
import { tipoCambioVigente } from "@/lib/tipo-cambio";
import { traerCampos } from "@/lib/datos/catalogos";
import { hectareasPropias } from "@/lib/campos";
import { SidebarNav } from "./sidebar-nav";
import { MobileTopbar } from "./mobile-topbar";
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
  const { user, rol, nombre } = await sesionActual();

  // La cotización sale de la base, no de un fixture: toda cifra en dólares de
  // cualquier pantalla se convirtió con ella.
  const supabase = await crearClienteServidor();
  const tipoCambio = await tipoCambioVigente(supabase);

  // El contexto del establecimiento sale de la base: antes eran dos constantes
  // y decían 1.810 ha aunque la base dijera otra cosa.
  const campos = await traerCampos();

  // La moneda elegida viaja en cookie para que el HTML del servidor salga ya en
  // la moneda correcta: si se decidiera en el cliente, cada carga mostraría un
  // parpadeo de dólares a pesos.
  const moneda: Moneda = esMoneda((await cookies()).get(COOKIE_MONEDA)?.value);

  // El mismo usuario para las dos superficies: el menú de mobile también dice
  // quién está adentro y deja cerrar sesión.
  const usuario = {
    // Sin nombre en el perfil, el mail alcanza para saber con qué cuenta
    // estás; "Usuario" no le sirve a nadie.
    nombre: nombre ?? user?.email ?? "Sin sesión",
    rol: rotularRol(rol),
  };

  return (
    <MonedaProvider
      inicial={moneda}
      tipoCambio={tipoCambio?.valor ?? null}
      fechaTipoCambio={tipoCambio?.fecha ?? null}
    >
      <div className="flex h-dvh overflow-hidden">
        <SidebarNav usuario={usuario} />

        {/* La única región que scrollea. El sidebar y la barra de mobile quedan
          quietos; se mueve el contenido. */}
        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <MobileTopbar usuario={usuario} />
          <Topbar
            tipoCambio={tipoCambio}
            campos={campos.length}
            hectareas={hectareasPropias(campos)}
          />
          <main className="flex-1 px-4 pt-5 pb-14 lg:px-10 lg:pt-8">
            <AreaHeader />
            {children}
          </main>
        </div>
      </div>
    </MonedaProvider>
  );
}
