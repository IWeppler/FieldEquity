"use client";

import { useRouter } from "next/navigation";

import { FormularioCarga } from "@/components/carga/formulario-carga";
import { guardarDestete, guardarTacto } from "@/app/(app)/hacienda/acciones";

/**
 * Cargar un tacto o un destete desde Producción.
 *
 * Son los dos datos que faltan para medir la cadena reproductiva —- preñez,
 * destete, kilos de ternero por vaca—-. Si el calendario tenía el dato como
 * pendiente, al guardar se da por resuelto.
 */

const hoy = () => new Date().toISOString().slice(0, 10);

export function ModalTacto() {
  const router = useRouter();
  return (
    <FormularioCarga
      titulo="Cargar un tacto"
      descripcion="Cuántas vacas se revisaron y cuántas quedaron preñadas. Si se tactó por lote (vacas, vaquillonas), cargá uno por lote. Aparece en la tabla si la fecha cae en el ejercicio elegido."
      className="hidden lg:inline-flex"
      campos={[
        { key: "fecha", label: "Fecha del tacto", tipo: "fecha", inicial: hoy() },
        {
          key: "lote",
          label: "Lote",
          tipo: "texto",
          inicial: "Vacas de cría (rodeo general)",
          hint: "Qué se tactó: el rodeo general, las vaquillonas, un potrero.",
        },
        { key: "revisadas", label: "Vacas revisadas", tipo: "numero", paso: "1", medio: true },
        { key: "prenadas", label: "Preñadas", tipo: "numero", paso: "1", medio: true },
        {
          key: "nota",
          label: "Nota",
          tipo: "texto",
          opcional: true,
          hint: "Opcional: quién tactó, cabeza y cola de parición, lo que haga falta recordar.",
        },
      ]}
      onGuardar={async (v) => {
        const r = await guardarTacto({
          fecha: v.fecha,
          lote: v.lote,
          revisadas: Number(v.revisadas),
          prenadas: Number(v.prenadas),
          nota: v.nota,
        });
        if ("ok" in r) router.refresh();
        return r;
      }}
    />
  );
}

export function ModalDestete() {
  const router = useRouter();
  return (
    <FormularioCarga
      titulo="Cargar un destete"
      descripcion="Cuántos terneros se destetaron y, si se pesaron, con qué peso promedio. Sin peso se guarda igual: el dato de cabezas ya sirve. Aparece en la tabla si la fecha cae en el ejercicio elegido."
      className="hidden lg:inline-flex"
      campos={[
        { key: "fecha", label: "Fecha del destete", tipo: "fecha", inicial: hoy() },
        { key: "terneros", label: "Terneros destetados", tipo: "numero", paso: "1", medio: true },
        {
          key: "peso",
          label: "Peso promedio (kg)",
          tipo: "numero",
          paso: "0.1",
          opcional: true,
          medio: true,
          hint: "Opcional.",
        },
        {
          key: "nota",
          label: "Nota",
          tipo: "texto",
          opcional: true,
          hint: "Opcional: machos y hembras, a dónde fueron, lo que haga falta recordar.",
        },
      ]}
      onGuardar={async (v) => {
        const r = await guardarDestete({
          fecha: v.fecha,
          terneros: Number(v.terneros),
          pesoPromedio: v.peso ? Number(v.peso) : null,
          nota: v.nota,
        });
        if ("ok" in r) router.refresh();
        return r;
      }}
    />
  );
}
