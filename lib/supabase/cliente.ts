import { createBrowserClient } from "@supabase/ssr";

/**
 * Cliente de Supabase para el navegador.
 *
 * La clave publishable es pública a propósito: lo que protege los datos es RLS,
 * no la clave. Cada policy pregunta por el rol del perfil —- administrador
 * escribe, inversor solo lee —- así que un cliente con esta clave y sin sesión
 * no ve una sola fila.
 */
export function crearClienteNavegador() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
