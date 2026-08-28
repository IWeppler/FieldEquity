-- =============================================================================
-- Superficie ganadera vigente: arregla el denominador de todo lo agronómico
-- =============================================================================
--
-- El sistema venía dividiendo kilos, equivalentes vaca y margen por las 1.810
-- ha de los DOS campos, con Don Pancho arrendado. Los valores reales eran casi
-- el doble: la carga no era 0,83 EV/ha sino 1,63.
--
-- El uso se modela como HISTORIAL y no como atributo del campo. Un campo que
-- pasa a arrendado en abril cambia el denominador de ese ejercicio, y sin
-- fechas ese cambio se lee como un derrumbe productivo que nunca ocurrió. Por
-- eso cada ejercicio guarda además la superficie ganadera con la que se
-- calculó, ponderada por días.
--
-- Dos reglas que no se mezclan:
--   - agronómico  → superficie GANADERA vigente, ponderada por días.
--   - patrimonial → superficie TOTAL. La tierra arrendada sigue siendo capital.

create table if not exists public.establecimiento_uso (
  id                 uuid primary key default gen_random_uuid(),
  establecimiento_id uuid not null references public.establecimiento (id),
  desde              date not null,
  hasta              date,
  uso                text not null
                     check (uso in ('ganadero', 'arrendado', 'arrendado_sin_canon')),
  superficie_ha      numeric(10, 2) not null check (superficie_ha > 0),
  canon_usd_ha       numeric(10, 2) check (canon_usd_ha is null or canon_usd_ha >= 0),
  nota               text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  synced_at          timestamptz,
  deleted_at         timestamptz,
  check (hasta is null or hasta > desde)
);

comment on table public.establecimiento_uso is
  'Para qué se usó cada campo y desde cuándo. Es historial, no atributo: un campo que pasa a arrendado a mitad de ejercicio cambia el denominador de TODO indicador agronómico.';
comment on column public.establecimiento_uso.uso is
  'ganadero suma a la superficie que sostiene hacienda; arrendado y arrendado_sin_canon no. La diferencia entre los dos es solo si entra renta.';
comment on column public.establecimiento_uso.hasta is
  'Null = vigente. El período abierto es el uso de hoy.';

create index if not exists establecimiento_uso_vigencia_idx
  on public.establecimiento_uso (establecimiento_id, desde)
  where deleted_at is null;

create trigger establecimiento_uso_lww before update on public.establecimiento_uso
  for each row execute function public.lww_guard();

alter table public.establecimiento_uso enable row level security;

create policy establecimiento_uso_select on public.establecimiento_uso
  for select to authenticated
  using (public.es_administrador() or public.es_inversor());
create policy establecimiento_uso_insert on public.establecimiento_uso
  for insert to authenticated with check (public.es_administrador());
create policy establecimiento_uso_update on public.establecimiento_uso
  for update to authenticated
  using (public.es_administrador() or public.es_inversor())
  with check (public.es_administrador());

alter table public.establecimiento
  add column if not exists receptividad_ev_ha numeric(6, 3)
    check (receptividad_ev_ha is null or receptividad_ev_ha > 0);

comment on column public.establecimiento.receptividad_ev_ha is
  'Equivalentes vaca por hectárea que sostiene ESTE campo. Un parámetro por establecimiento, no por potrero.';

alter table public.ejercicios
  add column if not exists superficie_ganadera_ha numeric(10, 2)
    check (superficie_ganadera_ha is null or superficie_ganadera_ha >= 0);

comment on column public.ejercicios.superficie_ganadera_ha is
  'Superficie ganadera PONDERADA POR DÍAS del ejercicio. Se guarda al cerrar y se muestra al lado de cada indicador por hectárea: sin ella, un cambio de denominador se confunde con una caída de producción.';
