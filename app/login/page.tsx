import Image from "next/image";

import { FormularioLogin } from "@/components/auth/formulario-login";
import { EXPLOTACION } from "@/lib/dominio";

/**
 * Entrada al sistema, en dos paneles.
 *
 * A la izquierda el formulario, a la derecha el campo. La foto no es decoración
 * de stock: es el ganado de La Media Luna al atardecer, y quien entra acá lo
 * reconoce. Un login genérico no dice de qué establecimiento es el sistema.
 *
 * En mobile la foto se va entera. Un teléfono en el campo, con sol y una mano
 * ocupada, necesita los dos campos arriba de todo, no media pantalla de paisaje
 * empujando la contraseña abajo del teclado.
 */
export default async function LoginPage(props: PageProps<"/login">) {
  const params = await props.searchParams;
  const volver =
    typeof params.volver === "string" ? params.volver : "/dashboard";

  return (
    <main className="bg-background grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* ----------------------------------------------------- el formulario */}
      <div className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <h1 className="text-h1 text-text-primary">{EXPLOTACION.nombre}</h1>
          <p className="text-body-sm text-text-secondary mt-2 mb-8">
            {EXPLOTACION.ubicacion}
          </p>

          <FormularioLogin volver={volver} />
        </div>
      </div>

      {/* ------------------------------------------------------------ la foto */}
      <div className="relative hidden lg:block">
        <Image
          src="/farm.jpg"
          alt="Ganado pastando en La Media Luna al atardecer"
          fill
          sizes="(min-width: 1024px) 55vw, 0px"
          className="object-cover"
          priority
        />
        {/* Degradado desde abajo: sostiene el texto sin apagar la foto, y tapa
            el corte duro contra el panel del formulario. */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      </div>
    </main>
  );
}
