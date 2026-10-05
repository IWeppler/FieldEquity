-- =============================================================================
-- Saldos de caja y bancos
-- =============================================================================
--
-- La composición del patrimonio tenía campos y hacienda, pero no la plata
-- disponible: el sistema no lleva caja. Esto no es un libro de caja —- no se
-- registra cada movimiento—: es la foto del saldo de cada cuenta en una fecha,
-- igual que un conteo de hacienda. El último saldo de cada cuenta es la
-- liquidez de hoy.

create table if not exists public.saldos_liquidez (
  id                   uuid primary key default gen_random_uuid(),
  fecha                date not null,
  cuenta               text not null,
  monto                numeric(16, 2) not null,
  moneda_original      text not null default 'ARS' check (moneda_original in ('ARS', 'USD')),
  tipo_cambio_snapshot numeric(14, 6) check (tipo_cambio_snapshot is null or tipo_cambio_snapshot > 0),
  nota                 text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  synced_at            timestamptz,
  deleted_at           timestamptz,
  check (moneda_original = 'USD' or tipo_cambio_snapshot is not null)
);

comment on table public.saldos_liquidez is
  'Foto del saldo de cada cuenta (caja, banco) en una fecha. El último por cuenta es la liquidez de hoy.';

create trigger saldos_liquidez_lww before update on public.saldos_liquidez
  for each row execute function public.lww_guard();

alter table public.saldos_liquidez enable row level security;

create policy saldos_liquidez_select on public.saldos_liquidez for select to authenticated
  using (public.es_administrador() or public.es_inversor());
create policy saldos_liquidez_insert on public.saldos_liquidez for insert to authenticated
  with check (public.es_administrador());
create policy saldos_liquidez_update on public.saldos_liquidez for update to authenticated
  using (public.es_administrador() or public.es_inversor()) with check (public.es_administrador());
