-- Con qué dólar se valúa el negocio.
--
-- Estaba hardcodeado en el código ("oficial"). Un patrimonio de esta magnitud
-- valuado al oficial o a otra punta difiere muchísimo, así que el criterio es
-- una decisión del negocio: vive en la base, se elige desde Configuración y
-- queda escrito al lado de cada cifra que convierte.
--
-- Y no alcanza con el criterio de hoy: cada operación guarda con qué dólar se
-- convirtió. Sin eso, dentro de dos años nadie va a poder decir a qué cambio se
-- valuó la campaña 22/23 —- y una comparación entre ejercicios armada sobre
-- criterios distintos no compara nada.

alter table public.establecimiento
  add column if not exists fuente_conversion text not null default 'oficial'
    check (fuente_conversion in ('oficial', 'blue'));

comment on column public.establecimiento.fuente_conversion is
  'Casa de cambio con la que el sistema convierte pesos a dólares. Cambiarla cambia TODA cifra en dólares que no tenga snapshot propio.';

-- El snapshot ya existía; lo que faltaba es de qué dólar era.
alter table public.ventas
  add column if not exists fuente_conversion text
    check (fuente_conversion is null or fuente_conversion in ('oficial', 'blue'));
alter table public.compras
  add column if not exists fuente_conversion text
    check (fuente_conversion is null or fuente_conversion in ('oficial', 'blue'));
alter table public.gastos
  add column if not exists fuente_conversion text
    check (fuente_conversion is null or fuente_conversion in ('oficial', 'blue'));
alter table public.pagos_recibidos
  add column if not exists fuente_conversion text
    check (fuente_conversion is null or fuente_conversion in ('oficial', 'blue'));

comment on column public.ventas.fuente_conversion is
  'Con qué casa se armó tipo_cambio_snapshot. Se escribe al cargar y NO se recalcula: el criterio de hoy no puede reescribir la historia.';
comment on column public.compras.fuente_conversion is
  'Con qué casa se armó tipo_cambio_snapshot. Se escribe al cargar y NO se recalcula.';
comment on column public.gastos.fuente_conversion is
  'Con qué casa se armó tipo_cambio_snapshot. Se escribe al cargar y NO se recalcula.';
comment on column public.pagos_recibidos.fuente_conversion is
  'Con qué casa se armó tipo_cambio_snapshot. Se escribe al cargar y NO se recalcula.';
