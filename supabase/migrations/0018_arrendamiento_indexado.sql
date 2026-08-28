-- =============================================================================
-- Arrendamiento indexado a mercadería
-- =============================================================================
--
-- El canon de Don Pancho no es un importe: son 300 kg de maíz por hectárea por
-- año, en dos cobros, valuados al precio de CADA fecha. Un contrato así y uno
-- en pesos fijos son dos activos distintos, y el sistema tiene que poder
-- distinguirlos.
--
-- El patrón es el mismo que el de la moneda: cada cobro congela el precio de la
-- mercadería con su fuente, y el tipo de cambio si entró en pesos. Un cobro
-- viejo NO se revalúa con el maíz de hoy —- sería inventar plata que nunca
-- entró. Y los dos cobros de un año pueden caer a precios muy distintos: ese es
-- el riesgo del contrato, así que se guardan y se muestran por separado en vez
-- de promediarse.
--
-- Se elimina `renta_referencia_usd_ha`. Existía para comparar producir contra
-- alquilar usando una renta de zona que había puesto el sistema; ahora el
-- comparable es el canon REAL del mismo dueño, la misma zona y el mismo año.
-- Lo único que queda como parámetro es de qué mercado sale el precio, porque
-- Rosario y Matba no publican el mismo número.

create table if not exists public.precio_commodity (
  id         uuid primary key default gen_random_uuid(),
  cultivo    text not null check (cultivo in ('maiz', 'soja', 'trigo', 'novillo')),
  fecha      date not null,
  precio     numeric(14, 4) not null check (precio > 0),
  unidad     text not null default 'tn' check (unidad in ('kg', 'tn')),
  moneda     text not null default 'ARS' check (moneda in ('ARS', 'USD')),
  fuente     text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  synced_at  timestamptz,
  deleted_at timestamptz
);

comment on table public.precio_commodity is
  'Precio de la mercadería con la que se indexa el arrendamiento. Cada cobro se congela con el precio de SU fecha.';

create unique index if not exists precio_commodity_idx
  on public.precio_commodity (cultivo, fecha, fuente)
  where deleted_at is null;

create table if not exists public.contrato_arrendamiento (
  id                 uuid primary key default gen_random_uuid(),
  establecimiento_id uuid not null references public.establecimiento (id),
  kg_por_ha          numeric(10, 2) not null check (kg_por_ha > 0),
  cultivo            text not null default 'maiz'
                     check (cultivo in ('maiz', 'soja', 'trigo', 'novillo')),
  hectareas          numeric(10, 2) not null check (hectareas > 0),
  vigencia_desde     date not null,
  vigencia_hasta     date,
  meses_de_cobro     integer[] not null default '{4,10}',
  fuente_precio      text,
  nota               text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  synced_at          timestamptz,
  deleted_at         timestamptz,
  check (vigencia_hasta is null or vigencia_hasta > vigencia_desde)
);

comment on table public.contrato_arrendamiento is
  'El canon no es un importe fijo: son kilos de mercadería por hectárea, valuados al precio de cada cobro.';

create table if not exists public.cobro_arrendamiento (
  id                   uuid primary key default gen_random_uuid(),
  contrato_id          uuid not null references public.contrato_arrendamiento (id),
  fecha                date not null,
  kg_totales           numeric(14, 2) not null check (kg_totales > 0),
  precio_commodity     numeric(14, 4) not null check (precio_commodity > 0),
  unidad_precio        text not null default 'tn' check (unidad_precio in ('kg', 'tn')),
  fuente_precio        text not null,
  monto_ars            numeric(14, 2),
  monto_usd            numeric(14, 2),
  tipo_cambio_snapshot numeric(14, 6) check (tipo_cambio_snapshot is null or tipo_cambio_snapshot > 0),
  fuente_conversion    text check (fuente_conversion is null or fuente_conversion in ('oficial', 'blue')),
  nota                 text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  synced_at            timestamptz,
  deleted_at           timestamptz,
  check (monto_ars is not null or monto_usd is not null)
);

comment on table public.cobro_arrendamiento is
  'Cada cobro con el precio de mercadería y el tipo de cambio del día congelados. Un cobro viejo NO se revalúa con el precio de hoy.';

create index if not exists cobro_arrendamiento_fecha_idx
  on public.cobro_arrendamiento (fecha desc) where deleted_at is null;

create trigger precio_commodity_lww before update on public.precio_commodity
  for each row execute function public.lww_guard();
create trigger contrato_arrendamiento_lww before update on public.contrato_arrendamiento
  for each row execute function public.lww_guard();
create trigger cobro_arrendamiento_lww before update on public.cobro_arrendamiento
  for each row execute function public.lww_guard();

alter table public.precio_commodity enable row level security;
alter table public.contrato_arrendamiento enable row level security;
alter table public.cobro_arrendamiento enable row level security;

create policy precio_commodity_select on public.precio_commodity for select to authenticated
  using (public.es_administrador() or public.es_inversor());
create policy precio_commodity_insert on public.precio_commodity for insert to authenticated
  with check (public.es_administrador());
create policy precio_commodity_update on public.precio_commodity for update to authenticated
  using (public.es_administrador() or public.es_inversor()) with check (public.es_administrador());

create policy contrato_select on public.contrato_arrendamiento for select to authenticated
  using (public.es_administrador() or public.es_inversor());
create policy contrato_insert on public.contrato_arrendamiento for insert to authenticated
  with check (public.es_administrador());
create policy contrato_update on public.contrato_arrendamiento for update to authenticated
  using (public.es_administrador() or public.es_inversor()) with check (public.es_administrador());

create policy cobro_select on public.cobro_arrendamiento for select to authenticated
  using (public.es_administrador() or public.es_inversor());
create policy cobro_insert on public.cobro_arrendamiento for insert to authenticated
  with check (public.es_administrador());
create policy cobro_update on public.cobro_arrendamiento for update to authenticated
  using (public.es_administrador() or public.es_inversor()) with check (public.es_administrador());

alter table public.parametros_sistema
  add column if not exists fuente_precio_commodity text default 'Rosario';

comment on column public.parametros_sistema.fuente_precio_commodity is
  'De dónde sale el precio de la mercadería (Rosario, Matba). Es un parámetro: dos fuentes dan cánones distintos para el mismo contrato.';

alter table public.parametros_sistema
  drop column if exists renta_referencia_usd_ha;
