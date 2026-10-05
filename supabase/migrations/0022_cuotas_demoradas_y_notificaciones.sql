-- =============================================================================
-- Cuotas demoradas y notificaciones leídas
-- =============================================================================
--
-- Una cuota se da por cobrada sola a los 7 días de vencida: pedir que alguien
-- entre a confirmar cada cobro garantiza que el dato quede viejo. Lo que se
-- carga es la excepción: la cuota que no entró queda "demorada", y cuando
-- finalmente entra se marca cobrada. No hay un estado "no pagó" definitivo:
-- una demora siempre puede terminar en cobro.

alter table public.vencimientos
  add column if not exists demorada boolean not null default false,
  add column if not exists demorada_el date,
  add column if not exists demorada_nota text;

comment on column public.vencimientos.demorada is
  'Alguien avisó que la cuota no entró. Mientras sea true, cuenta como deuda.';

-- Las notificaciones se calculan de los datos (cuotas, calendario); lo único
-- que se guarda es quién ya leyó cuál, por una clave estable.
create table if not exists public.notificaciones_leidas (
  usuario_id  uuid not null references auth.users (id) on delete cascade,
  clave       text not null,
  leida_at    timestamptz not null default now(),
  primary key (usuario_id, clave)
);

comment on table public.notificaciones_leidas is
  'Qué notificación ya leyó cada usuario. La notificación en sí se deriva de los datos.';

alter table public.notificaciones_leidas enable row level security;

create policy notificaciones_leidas_select on public.notificaciones_leidas
  for select to authenticated using (usuario_id = auth.uid());
create policy notificaciones_leidas_insert on public.notificaciones_leidas
  for insert to authenticated with check (usuario_id = auth.uid());
create policy notificaciones_leidas_delete on public.notificaciones_leidas
  for delete to authenticated using (usuario_id = auth.uid());
