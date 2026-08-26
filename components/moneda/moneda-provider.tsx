"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";

/**
 * En qué moneda se lee y se carga la plata.
 *
 * **Pesos por defecto.** Es la moneda en la que se factura, se paga el flete y
 * se cobra la hacienda: pedirle al Administrador que convierta de cabeza para
 * cargar un gasto es pedirle que se equivoque.
 *
 * El dólar sigue estando a un click porque es la unidad en la que se piensa el
 * patrimonio y la única que permite comparar dos ejercicios separados por una
 * devaluación.
 *
 * Adentro del sistema los importes viajan SIEMPRE en dólares —- es el canónico
 * de los datos —- y esta capa solo decide cómo se muestran y cómo se leen los
 * que se escriben. Un solo lugar convierte, así ninguna pantalla puede quedar
 * en una moneda distinta de la otra.
 */

import { COOKIE_MONEDA, type Moneda } from "@/lib/moneda";

export type { Moneda };

type ContextoMoneda = {
  moneda: Moneda;
  cambiar: (moneda: Moneda) => void;
  /** ARS por USD. Null si nunca se sincronizó la cotización. */
  tipoCambio: number | null;
  fechaTipoCambio: string | null;
  /** De dólares canónicos a lo que se muestra. */
  aMostrar: (valorUSD: number) => number;
  /** De lo que alguien escribe a dólares canónicos. */
  aCanonico: (valorIngresado: number) => number;
};

const Contexto = createContext<ContextoMoneda | null>(null);

export function MonedaProvider({
  inicial,
  tipoCambio,
  fechaTipoCambio,
  children,
}: {
  inicial: Moneda;
  tipoCambio: number | null;
  fechaTipoCambio: string | null;
  children: ReactNode;
}) {
  const [moneda, setMoneda] = useState<Moneda>(inicial);
  const router = useRouter();
  const [, startTransition] = useTransition();

  const cambiar = useCallback(
    (nueva: Moneda) => {
      setMoneda(nueva);
      // Un año: es una preferencia, no una sesión. Y va en cookie y no en
      // localStorage para que el server render arranque en la misma moneda y no
      // haya un parpadeo de pesos a dólares en cada carga.
      document.cookie = `${COOKIE_MONEDA}=${nueva}; path=/; max-age=31536000; samesite=lax`;
      // La cookie sola no alcanza: media app se formatea en el servidor —- los
      // KPI del dashboard, las cobranzas —- y ese HTML ya salió con la moneda
      // anterior. Cambiar el estado de React no lo toca. Sin este refresh,
      // apretar USD movía los importes del cliente y dejaba los del servidor en
      // pesos: peor que no cambiar nada.
      startTransition(() => router.refresh());
    },
    [router],
  );

  const valor = useMemo<ContextoMoneda>(() => {
    // Sin cotización no se inventa una: mostrar pesos con un tipo de cambio
    // adivinado es peor que mostrar dólares.
    const tc = tipoCambio;
    const enPesos = moneda === "ARS" && tc !== null;

    return {
      moneda: tc === null ? "USD" : moneda,
      cambiar,
      tipoCambio: tc,
      fechaTipoCambio,
      aMostrar: (valorUSD) => (enPesos ? valorUSD * tc : valorUSD),
      aCanonico: (ingresado) => (enPesos ? ingresado / tc : ingresado),
    };
  }, [moneda, tipoCambio, fechaTipoCambio, cambiar]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useMoneda(): ContextoMoneda {
  const contexto = useContext(Contexto);
  if (!contexto) {
    throw new Error("useMoneda necesita estar adentro de <MonedaProvider>");
  }
  return contexto;
}
