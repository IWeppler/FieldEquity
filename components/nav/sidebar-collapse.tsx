"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "fe:sidebar-collapsed";

type SidebarCollapse = {
  collapsed: boolean;
  toggle: () => void;
};

/**
 * Estado colapsado del sidebar: vive en localStorage y lo leen tanto el
 * sidebar como el botón del navbar que lo pliega.
 *
 * Se lee con `useSyncExternalStore` en vez de context + efecto porque el dato
 * ya vive afuera de React. El snapshot del servidor es siempre "expandido"
 * (allá no hay localStorage), así que la hidratación coincide y React
 * re-renderiza con el valor real apenas monta. El `subscribe` escucha
 * `storage`, que además mantiene en sincronía dos pestañas abiertas.
 */

const listeners = new Set<() => void>();

function leer(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    // Modo privado o storage bloqueado: queda expandido, que es el default.
    return false;
  }
}

function getSnapshot(): boolean {
  return leer();
}

function getServerSnapshot(): boolean {
  return false;
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useSidebarCollapse(): SidebarCollapse {
  const collapsed = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const toggle = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, collapsed ? "0" : "1");
    } catch {
      // Sin persistencia no hay estado que compartir; el sidebar no se mueve.
    }
    // El evento `storage` solo llega a las OTRAS pestañas: a esta la avisamos.
    listeners.forEach((notify) => notify());
  }, [collapsed]);

  return { collapsed, toggle };
}
