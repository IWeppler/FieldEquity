import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/**
 * Cliente de Supabase para Server Components y Server Actions.
 *
 * Lee y escribe la sesión en las cookies del request. El `try/catch` del
 * `setAll` no es pereza: desde un Server Component no se pueden escribir
 * cookies, y ahí el refresco de token lo hace el proxy —- que sí puede.
 */
export async function crearClienteServidor() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesAEscribir) {
          try {
            for (const { name, value, options } of cookiesAEscribir) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Component: el proxy ya refrescó la sesión.
          }
        },
      },
    },
  );
}

/**
 * Los roles que escriben.
 *
 * Es el espejo exacto de `es_administrador()` en la base: administrador,
 * propietario e IT cargan datos; el inversor solo mira. Si esta lista y la
 * función de Postgres se separan, la UI ofrece botones que la base rechaza.
 */
export const ROLES_QUE_ESCRIBEN = ["administrador", "propietario", "it"];

export function puedeEscribir(rol: string | null): boolean {
  return rol !== null && ROLES_QUE_ESCRIBEN.includes(rol);
}

/**
 * Quién está mirando y con qué rol.
 *
 * El rol sale de `perfiles`, no del token: es la misma fuente que leen las
 * policies, así que la UI y la base nunca opinan distinto sobre quién puede
 * escribir.
 */
export async function sesionActual() {
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Misma forma en los dos caminos: quien la llama no tiene que preguntar si
  // hay sesión para saber si el objeto trae nombre.
  if (!user) {
    return {
      user: null,
      rol: null as string | null,
      nombre: null as string | null,
    };
  }

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("rol, nombre")
    .eq("id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  return { user, rol: perfil?.rol ?? null, nombre: perfil?.nombre ?? null };
}
