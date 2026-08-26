-- =============================================================================
-- La Media Luna — hectáreas dadas en arrendamiento
-- =============================================================================
--
-- Corrige a 0007, que leyó al revés la tenencia. No hay un tercer campo
-- alquilado: los campos son dos y los dos son propios. Lo que hay es una parte
-- de uno de ellos **dada en arrendamiento** a un tercero.
--
-- La diferencia no es de nombre, cambia las cuentas:
--
--   - Esas hectáreas SIGUEN SIENDO CAPITAL. Son de él; se las presta, no las
--     perdió. En 0007 quedaban fuera del capital, que era el error grande.
--   - Pero NO sostienen hacienda. Las cifras productivas —- carga por hectárea,
--     kilos por hectárea —- van sobre las hectáreas ganaderas, no sobre las
--     propias, o dan mejores de lo que son.
--   - Y rinden aparte: el arrendamiento es renta de la tierra, no resultado de
--     la ganadería. Mezclarlos esconde exactamente lo que hay que ver —- si el
--     negocio gana plata criando o solo por tener el campo.

-- -----------------------------------------------------------------------------
-- 1. Fuera el campo que no existe
-- -----------------------------------------------------------------------------

delete from public.establecimiento
 where nombre = 'Campo alquilado'
   and hectareas is null;

alter table public.establecimiento
  drop constraint if exists establecimiento_alquilado_sin_tasacion;

alter table public.establecimiento
  drop column if exists tenencia;

-- -----------------------------------------------------------------------------
-- 2. Qué parte de cada campo está arrendada
-- -----------------------------------------------------------------------------

alter table public.establecimiento
  add column hectareas_arrendadas numeric not null default 0
    check (hectareas_arrendadas >= 0),
  add column renta_por_hectarea numeric
    check (renta_por_hectarea is null or renta_por_hectarea >= 0);

-- No se puede alquilar más campo del que hay.
alter table public.establecimiento
  add constraint establecimiento_arrendadas_dentro_del_campo
  check (
    hectareas is null
    or hectareas_arrendadas <= hectareas
  );

comment on column public.establecimiento.hectareas_arrendadas is
  'Hectáreas de este campo dadas en arrendamiento a un tercero. Siguen siendo capital propio, pero no sostienen hacienda.';

comment on column public.establecimiento.renta_por_hectarea is
  'USD por hectárea y por año del arrendamiento. Es renta de la tierra: se mide contra el capital, no contra el resultado ganadero.';
