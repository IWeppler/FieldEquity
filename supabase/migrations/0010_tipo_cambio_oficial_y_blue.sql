-- =============================================================================
-- La Media Luna — solo oficial y blue, y un índice que sirva para el upsert
-- =============================================================================
--
-- Dos correcciones a 0009.
--
-- 1. El índice único era parcial (`where deleted_at is null`) y el upsert lo
--    infiere por columnas: Postgres responde "no unique or exclusion
--    constraint matching the ON CONFLICT specification" y la sincronización
--    falla entera. Pasa a ser un índice común sobre (fecha, fuente).
--
--    Se pierde poder revivir una cotización borrada con la misma fecha y
--    fuente, que no es un caso real: una cotización no se borra, se pisa con
--    una más fresca.
--
-- 2. Se guardan dos casas, no siete. El dueño mira oficial y blue; las otras
--    cinco eran ruido en una pantalla donde cada número tiene que significar
--    algo. El CHECK las deja fuera para que no vuelvan a entrar por descuido.

-- -----------------------------------------------------------------------------
-- 1. Un índice que el upsert pueda usar
-- -----------------------------------------------------------------------------

drop index if exists public.tipo_cambio_fecha_fuente_idx;

create unique index tipo_cambio_fecha_fuente_idx
  on public.tipo_cambio (fecha, fuente);

-- -----------------------------------------------------------------------------
-- 2. Oficial y blue
-- -----------------------------------------------------------------------------

delete from public.tipo_cambio
 where fuente not in ('oficial', 'blue');

alter table public.tipo_cambio
  drop constraint if exists tipo_cambio_fuente_check;

alter table public.tipo_cambio
  add constraint tipo_cambio_fuente_check
  check (fuente in ('oficial', 'blue'));

alter table public.tipo_cambio
  alter column fuente set default 'oficial';

comment on column public.tipo_cambio.fuente is
  'oficial o blue. La app convierte con la que declara lib/tipo-cambio.ts.';
