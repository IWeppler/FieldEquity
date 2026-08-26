import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Refresco de sesión y portón de entrada.
 *
 * En Next 16 esto se llama proxy, no middleware —- mismo lugar, mismo momento,
 * nombre nuevo. Hace dos cosas: renueva el token de Supabase antes de que la
 * página lo use (un Server Component no puede escribir cookies, acá sí) y
 * manda al login a quien no tiene sesión.
 *
 * Es un chequeo optimista, no la autorización: la que decide de verdad es RLS
 * en la base, y cada Server Action vuelve a preguntar quién llama. El proxy
 * solo evita que una pantalla vacía haga pensar que el sistema se rompió.
 */
export async function proxy(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesAEscribir) {
          for (const { name, value } of cookiesAEscribir) {
            request.cookies.set(name, value);
          }
          respuesta = NextResponse.next({ request });
          for (const { name, value, options } of cookiesAEscribir) {
            respuesta.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const esLogin = request.nextUrl.pathname.startsWith("/login");

  if (!user && !esLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // De dónde venía, para devolverlo ahí después de entrar.
    url.searchParams.set("volver", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  if (user && esLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return respuesta;
}

export const config = {
  // Todo menos los estáticos de Next y el design system, que no lee datos.
  matcher: [
    "/((?!_next/static|_next/image|design-system|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
