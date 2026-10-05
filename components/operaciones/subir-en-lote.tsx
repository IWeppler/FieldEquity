"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RiUploadCloud2Line } from "@remixicon/react";

import { Button } from "@/components/primitives/button";
import { crearClienteNavegador } from "@/lib/supabase/cliente";

/**
 * Sube varios comprobantes de una vez.
 *
 * Cada archivo se reconoce por su nombre: el nombre original de la carpeta
 * (el que le puso el campo, "Rosgan Palermo.pdf") o el número de liquidación
 * ("0005-00044931.pdf"). Lo que no se reconoce no se sube y se avisa. Va con
 * la sesión de quien está adentro: el bucket solo acepta administradores.
 */

/** Nombre con el que llegaron los papeles a la carpeta → ruta en el bucket. */
const NOMBRES_ORIGINALES: Record<string, string> = {
  "liquidacion agosto 2023.jpg": "0005-00036091.jpg",
  "la medialuna de tostado liq venta 13-2180 rosgan 08-11-23.pdf": "0013-00002180.pdf",
  "cooperativa agric gan ltdaguillermo lehmann_liquid-2.pdf": "2106-00014040.pdf",
  "lemhann marzo 24.pdf": "2106-00014376.pdf",
  "venta 35 vacas mayo 2024.pdf": "0005-00042902.pdf",
  "liquidacion feria.jpg": "0005-00044730.jpg",
  "rosgan palermo.pdf": "0005-00044931.pdf",
  "rosgan septiembre.pdf": "0005-00046688.pdf",
  "vacas 28, noviembre.pdf": "0005-00047632.pdf",
  "liquidacion novillitos noviembre.pdf": "0005-00047642.pdf",
  "venta feria nov 24.pdf": "0005-00047864.pdf",
  "rosgan expoagro 2025.pdf": "0005-00050695.pdf",
  "tern m y h": "0005-00053274.pdf",
  "venta 11 vacas.pdf": "0005-00053466.pdf",
  "venta 9 toros.pdf": "0013-00003772_3773.pdf",
  "55 vacas capitalizacion.pdf": "2005-00003880.pdf",
  "novillos 10.. 30-11-2025.pdf": "2005-00003906.pdf",
  "rosgan febrero 20 tm.pdf": "0005-00058753.pdf",
  "feria marzo 26.jpg": "0005-00059837.jpg",
  "feria toros marzo.jpg": "0005-00059842.jpg",
  "30 vacas rosgan marzo.jpg": "0005-00060361.jpg",
  "vacas 65": "0005-00063362.jpg",
};

/** Tipo por contenido: dos archivos llegaron sin extensión. */
function tipoDe(ruta: string, archivo: File) {
  if (archivo.type) return archivo.type;
  return ruta.endsWith(".pdf") ? "application/pdf" : "image/jpeg";
}

export function SubirEnLote({ esperados }: { esperados: string[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [log, setLog] = useState<{ archivo: string; ok: boolean; texto: string }[]>([]);
  const [subiendo, setSubiendo] = useState(false);
  const router = useRouter();

  async function subir(archivos: FileList) {
    setSubiendo(true);
    setLog([]);
    const supabase = crearClienteNavegador();
    const resultado: typeof log = [];

    for (const archivo of Array.from(archivos)) {
      const nombre = archivo.name.toLowerCase();
      const ruta =
        NOMBRES_ORIGINALES[nombre] ??
        (esperados.includes(archivo.name) ? archivo.name : null);

      if (!ruta) {
        resultado.push({ archivo: archivo.name, ok: false, texto: "No se reconoce: no se subió" });
        continue;
      }

      const { error } = await supabase.storage
        .from("comprobantes")
        .upload(ruta, archivo, { upsert: true, contentType: tipoDe(ruta, archivo) });

      resultado.push({
        archivo: archivo.name,
        ok: !error,
        texto: error ? error.message : `→ ${ruta}`,
      });
      setLog([...resultado]);
    }

    setLog(resultado);
    setSubiendo(false);
    router.refresh();
  }

  const subidos = log.filter((l) => l.ok).length;

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={input}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) void subir(e.target.files);
          e.target.value = "";
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={subiendo}
          onClick={() => input.current?.click()}
        >
          <RiUploadCloud2Line size={16} aria-hidden />
          {subiendo ? "Subiendo…" : "Elegir archivos"}
        </Button>
        <span className="text-caption text-text-secondary">
          Se pueden elegir todos juntos, con el nombre que tienen en la carpeta.
        </span>
      </div>
      {log.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="text-body-sm text-text-primary font-semibold">
            {subidos} de {log.length} subidos
          </p>
          <ul className="text-caption flex flex-col gap-0.5">
            {log.map((l) => (
              <li key={l.archivo} className={l.ok ? "text-text-secondary" : "text-danger-foreground"}>
                {l.archivo} {l.texto}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
