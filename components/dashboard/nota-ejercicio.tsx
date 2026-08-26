import { RiInformationLine } from "@remixicon/react";

/**
 * Qué pasó esta campaña, en las palabras del que estuvo.
 *
 * Acá SOLO se lee. La nota se escribe en el momento de cargar los datos —- que
 * es cuando quien la escribe se acuerda de la inundación y de por qué vendió los
 * terneros antes—- y no desde el dashboard, que es la superficie de lectura del
 * inversor.
 *
 * Sin nota, este bloque no existe. Un cartel que pide llenar algo no le sirve a
 * quien vino a leer un retorno.
 */
export function NotaEjercicio({
  etiqueta,
  nota,
}: {
  etiqueta: string;
  nota: string | null;
}) {
  if (!nota) return null;

  return (
    <div className="border-border bg-surface/50 flex items-start gap-3 rounded-lg border p-4">
      <RiInformationLine
        size={18}
        aria-hidden
        className="text-accent-text mt-0.5 shrink-0"
      />
      <div className="min-w-0">
        <p className="text-label text-text-muted mb-1 uppercase">
          Qué pasó en {etiqueta}
        </p>
        <p className="text-body text-text-primary">{nota}</p>
      </div>
    </div>
  );
}
