-- =============================================================================
-- La Media Luna — dos campos propios y uno alquilado
-- =============================================================================
--
-- El sistema asumía un solo establecimiento. Son tres: Don Pancho y La Media
-- Luna, propios, y un campo alquilado. Eso cambia dos cosas que importan:
--
--   1. El capital en tierra es la suma de LOS PROPIOS. Lo alquilado produce
--      pero no es capital del dueño; sumarlo infla el denominador y hunde el
--      retorno, que es exactamente el error que este sistema existe para no
--      cometer.
--   2. La superficie que se trabaja incluye lo alquilado. Son dos números
--      distintos y hasta ahora eran el mismo.
--
-- Lo que NO se hace acá: colgar la hacienda de un campo. El dueño no lleva
-- cuántas cabezas hay en cada uno, y obligarlo a decirlo en cada movimiento es
-- inventar un dato que después nadie mantiene. `potreros.establecimiento_id`
-- queda opcional: si algún día quiere abrirlo, el lugar ya está.

-- -----------------------------------------------------------------------------
-- 1. Cada campo con su superficie y su tasación
-- -----------------------------------------------------------------------------

alter table public.establecimiento
  add column tenencia text not null default 'propio'
    check (tenencia in ('propio', 'alquilado')),
  add column hectareas numeric
    check (hectareas is null or hectareas > 0),
  add column valor_por_hectarea numeric
    check (valor_por_hectarea is null or valor_por_hectarea >= 0),
  add column tasado_al date;

-- Un campo alquilado no tiene valor por hectárea: no es capital de quien lo
-- trabaja. Si lo tuviera, alguien lo terminaría sumando.
alter table public.establecimiento
  add constraint establecimiento_alquilado_sin_tasacion
  check (tenencia = 'propio' or valor_por_hectarea is null);

comment on column public.establecimiento.tenencia is
  'propio entra en el capital en tierra; alquilado suma superficie trabajada y nada más.';

comment on column public.establecimiento.valor_por_hectarea is
  'USD por hectárea de la última tasación. Va con tasado_al: un valor sin fecha no se puede discutir.';

-- -----------------------------------------------------------------------------
-- 2. De qué campo es cada potrero —- si es que a alguien le importa
-- -----------------------------------------------------------------------------

alter table public.potreros
  add column establecimiento_id uuid references public.establecimiento (id);

comment on column public.potreros.establecimiento_id is
  'Opcional a propósito. El stock y los movimientos no lo necesitan: nadie lleva la cuenta de cuántas cabezas hay en cada campo.';

-- -----------------------------------------------------------------------------
-- 3. Los tres campos
-- -----------------------------------------------------------------------------
--
-- El alquilado entra sin superficie: el dato todavía no está y una hectárea
-- inventada se propaga a todo el resto de las cuentas. Se completa desde
-- Configuración.

insert into public.establecimiento (nombre, ubicacion, tenencia, hectareas, valor_por_hectarea, tasado_al)
values
  ('Don Pancho',     null,                 'propio',    890, 900, '2026-03-31'),
  ('La Media Luna',  'Tostado, Santa Fé',  'propio',    920, 400, '2026-03-31'),
  ('Campo alquilado', null,                'alquilado', null, null, null);
