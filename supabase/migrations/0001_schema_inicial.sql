-- =============================================================================
-- La Media Luna — schema inicial
-- Sistema de gestión ganadera, offline-first.
-- Roles: "padre" (carga datos: select/insert/update) y "tio" (solo select).
-- =============================================================================

create extension if not exists pgcrypto;

-- =============================================================================
-- 1. Roles y perfiles
-- =============================================================================

create table public.perfiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nombre      text,
  rol         text not null default 'tio' check (rol in ('padre', 'tio')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  synced_at   timestamptz,
  deleted_at  timestamptz
);

comment on table public.perfiles is
  'Mapea auth.users -> rol. Los usuarios nuevos entran como "tio" (solo lectura) hasta que se los promueva a mano.';

-- SECURITY DEFINER: evita recursión de RLS al consultar perfiles desde las
-- policies de las demás tablas.
create or replace function public.rol_actual()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select p.rol
  from public.perfiles p
  where p.id = (select auth.uid())
    and p.deleted_at is null
$fn$;

create or replace function public.es_padre()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select public.rol_actual() = 'padre'
$fn$;

create or replace function public.es_usuario_conocido()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select public.rol_actual() in ('padre', 'tio')
$fn$;

-- Alta automática del perfil cuando se crea el usuario en auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  insert into public.perfiles (id, nombre)
  values (new.id, new.raw_user_meta_data ->> 'nombre')
  on conflict (id) do nothing;
  return new;
end;
$fn$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- 2. Offline-first: last-write-wins por updated_at
-- =============================================================================
--
-- El cliente es dueño de updated_at: lo estampa cuando edita, con o sin
-- conexión. Al sincronizar hace:
--
--   insert into <tabla> (...) values (...)
--   on conflict (id) do update set ...
--
-- y este trigger descarta la escritura si llega con un updated_at más viejo
-- que el que ya tiene la fila. Devolver OLD en un BEFORE UPDATE cancela la
-- actualización sin tirar error, así que el cliente puede reintentar sin
-- romperse ni entrar en loop.

create or replace function public.lww_guard()
returns trigger
language plpgsql
as $fn$
begin
  if new.updated_at is null then
    new.updated_at := now();
  end if;

  -- Escritura vieja: se ignora, gana la fila que ya está.
  if new.updated_at < old.updated_at then
    return old;
  end if;

  -- created_at es inmutable.
  new.created_at := old.created_at;

  return new;
end;
$fn$;

-- =============================================================================
-- 3. Configuración
-- =============================================================================

create table public.establecimiento (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  ubicacion   text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  synced_at   timestamptz,
  deleted_at  timestamptz
);

create table public.categorias_hacienda (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  descripcion text,
  orden       integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  synced_at   timestamptz,
  deleted_at  timestamptz
);

create unique index categorias_hacienda_nombre_key
  on public.categorias_hacienda (lower(nombre))
  where deleted_at is null;

create table public.potreros (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  hectareas   numeric(10, 2) check (hectareas is null or hectareas > 0),
  descripcion text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  synced_at   timestamptz,
  deleted_at  timestamptz
);

create unique index potreros_nombre_key
  on public.potreros (lower(nombre))
  where deleted_at is null;

create table public.categorias_gasto (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  descripcion text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  synced_at   timestamptz,
  deleted_at  timestamptz
);

create unique index categorias_gasto_nombre_key
  on public.categorias_gasto (lower(nombre))
  where deleted_at is null;

create table public.precios_referencia (
  id            uuid primary key default gen_random_uuid(),
  categoria_id  uuid not null references public.categorias_hacienda (id),
  precio_por_kg numeric(12, 4) not null check (precio_por_kg >= 0),
  fecha         date not null,
  fuente        text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  synced_at     timestamptz,
  deleted_at    timestamptz
);

create index precios_referencia_categoria_fecha_idx
  on public.precios_referencia (categoria_id, fecha desc)
  where deleted_at is null;

create table public.tipo_cambio (
  id            uuid primary key default gen_random_uuid(),
  fecha         date not null,
  valor_ars_usd numeric(14, 6) not null check (valor_ars_usd > 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  synced_at     timestamptz,
  deleted_at    timestamptz
);

create unique index tipo_cambio_fecha_key
  on public.tipo_cambio (fecha)
  where deleted_at is null;

-- =============================================================================
-- 4. Hacienda
-- =============================================================================

create table public.movimientos_hacienda (
  id                 uuid primary key default gen_random_uuid(),
  categoria_id       uuid not null references public.categorias_hacienda (id),
  cantidad           integer not null check (cantidad <> 0),
  tipo               text not null check (
                       tipo in ('nacimiento', 'compra', 'venta', 'muerte', 'traslado', 'ajuste')
                     ),
  potrero_origen_id  uuid references public.potreros (id),
  potrero_destino_id uuid references public.potreros (id),
  fecha              date not null,
  nota               text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  synced_at          timestamptz,
  deleted_at         timestamptz,

  -- Un traslado es "de donde a donde": exige los dos extremos en la MISMA fila,
  -- para que no haga falta cargar dos filas espejadas que una sync parcial
  -- podria dejar a medias.
  constraint movimientos_traslado_completo check (
    tipo <> 'traslado'
    or (potrero_origen_id is not null
        and potrero_destino_id is not null
        and potrero_origen_id <> potrero_destino_id)
  ),

  -- Altas: la hacienda entra a un potrero, no sale de ninguno.
  constraint movimientos_altas_sin_origen check (
    tipo not in ('nacimiento', 'compra') or potrero_origen_id is null
  ),

  -- Bajas: la hacienda sale de un potrero, no entra a ninguno.
  constraint movimientos_bajas_sin_destino check (
    tipo not in ('venta', 'muerte') or potrero_destino_id is null
  )
);

comment on column public.movimientos_hacienda.cantidad is
  'Entero distinto de cero. El signo lo pone el cliente segun el tipo (altas positivas, bajas negativas); "ajuste" admite ambos. Asi el stock por categoria es un SUM(cantidad) directo.';

comment on column public.movimientos_hacienda.potrero_origen_id is
  'Potrero del que sale la hacienda: bajas (venta, muerte) y traslados. Opcional salvo en traslado.';

comment on column public.movimientos_hacienda.potrero_destino_id is
  'Potrero al que entra la hacienda: altas (nacimiento, compra) y traslados. Opcional salvo en traslado.';

create index movimientos_hacienda_fecha_idx
  on public.movimientos_hacienda (fecha desc)
  where deleted_at is null;

create index movimientos_hacienda_categoria_idx
  on public.movimientos_hacienda (categoria_id)
  where deleted_at is null;

create index movimientos_hacienda_potrero_origen_idx
  on public.movimientos_hacienda (potrero_origen_id)
  where deleted_at is null and potrero_origen_id is not null;

create index movimientos_hacienda_potrero_destino_idx
  on public.movimientos_hacienda (potrero_destino_id)
  where deleted_at is null and potrero_destino_id is not null;

create table public.prenez (
  id                     uuid primary key default gen_random_uuid(),
  fecha                  date not null,
  lote_o_categoria       text not null,
  cantidad_diagnosticada integer not null check (cantidad_diagnosticada >= 0),
  cantidad_prenada       integer not null check (cantidad_prenada >= 0),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  synced_at              timestamptz,
  deleted_at             timestamptz,
  constraint prenez_prenadas_no_supera_diagnosticadas
    check (cantidad_prenada <= cantidad_diagnosticada)
);

create index prenez_fecha_idx
  on public.prenez (fecha desc)
  where deleted_at is null;

create table public.destete (
  id                uuid primary key default gen_random_uuid(),
  fecha             date not null,
  cantidad_terneros integer not null check (cantidad_terneros >= 0),
  peso_promedio     numeric(10, 2) check (peso_promedio is null or peso_promedio > 0),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  synced_at         timestamptz,
  deleted_at        timestamptz
);

create index destete_fecha_idx
  on public.destete (fecha desc)
  where deleted_at is null;

-- =============================================================================
-- 5. Operaciones
-- =============================================================================

create table public.ventas (
  id                   uuid primary key default gen_random_uuid(),
  categoria_id         uuid not null references public.categorias_hacienda (id),
  cantidad             integer not null check (cantidad > 0),
  peso                 numeric(12, 2) check (peso is null or peso >= 0),
  precio_por_kg        numeric(12, 4) check (precio_por_kg is null or precio_por_kg >= 0),
  total                numeric(14, 2) not null check (total >= 0),
  comprador            text,
  comision             numeric(14, 2) not null default 0 check (comision >= 0),
  fecha                date not null,
  tipo_cambio_snapshot numeric(14, 6) check (tipo_cambio_snapshot is null or tipo_cambio_snapshot > 0),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  synced_at            timestamptz,
  deleted_at           timestamptz
);

comment on column public.ventas.total is
  'Monto en ARS. Lo calcula el cliente (no es columna generada) para que la venta se pueda cargar offline con importes cerrados a mano.';

comment on column public.ventas.tipo_cambio_snapshot is
  'ARS/USD vigente al momento de la operacion, congelado en la fila.';

create index ventas_fecha_idx
  on public.ventas (fecha desc)
  where deleted_at is null;

create index ventas_categoria_idx
  on public.ventas (categoria_id)
  where deleted_at is null;

create table public.pagos_recibidos (
  id                   uuid primary key default gen_random_uuid(),
  venta_id             uuid not null references public.ventas (id),
  monto                numeric(14, 2) not null check (monto > 0),
  fecha                date not null,
  tipo_cambio_snapshot numeric(14, 6) check (tipo_cambio_snapshot is null or tipo_cambio_snapshot > 0),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  synced_at            timestamptz,
  deleted_at           timestamptz
);

create index pagos_recibidos_venta_idx
  on public.pagos_recibidos (venta_id)
  where deleted_at is null;

create index pagos_recibidos_fecha_idx
  on public.pagos_recibidos (fecha desc)
  where deleted_at is null;

create table public.compras (
  id                   uuid primary key default gen_random_uuid(),
  categoria_id         uuid not null references public.categorias_hacienda (id),
  cantidad             integer not null check (cantidad > 0),
  peso                 numeric(12, 2) check (peso is null or peso >= 0),
  precio_por_kg        numeric(12, 4) check (precio_por_kg is null or precio_por_kg >= 0),
  total                numeric(14, 2) not null check (total >= 0),
  vendedor             text,
  fecha                date not null,
  tipo_cambio_snapshot numeric(14, 6) check (tipo_cambio_snapshot is null or tipo_cambio_snapshot > 0),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  synced_at            timestamptz,
  deleted_at           timestamptz
);

comment on column public.compras.precio_por_kg is
  'Mismo eje que ventas.precio_por_kg, para poder comparar precio de referencia vs. precio realizado con la misma unidad de los dos lados.';

comment on column public.compras.total is
  'Monto total en ARS. Igual que en ventas, lo cierra el cliente a mano; no es columna generada.';

create index compras_fecha_idx
  on public.compras (fecha desc)
  where deleted_at is null;

create index compras_categoria_idx
  on public.compras (categoria_id)
  where deleted_at is null;

create table public.gastos (
  id                   uuid primary key default gen_random_uuid(),
  categoria_gasto_id   uuid not null references public.categorias_gasto (id),
  monto                numeric(14, 2) not null check (monto >= 0),
  fecha                date not null,
  descripcion          text,
  tipo_cambio_snapshot numeric(14, 6) check (tipo_cambio_snapshot is null or tipo_cambio_snapshot > 0),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  synced_at            timestamptz,
  deleted_at           timestamptz
);

create index gastos_fecha_idx
  on public.gastos (fecha desc)
  where deleted_at is null;

create index gastos_categoria_idx
  on public.gastos (categoria_gasto_id)
  where deleted_at is null;

-- =============================================================================
-- 6. Triggers LWW + índices de sincronización
-- =============================================================================
--
-- El índice sobre updated_at es el que usa el pull incremental del cliente:
--   select * from <tabla> where updated_at > :ultimo_sync
-- No lleva filtro por deleted_at a propósito: el pull tiene que traer también
-- los tombstones para que el borrado se propague al celular.

do $bloque$
declare
  t text;
  tablas text[] := array[
    'perfiles',
    'establecimiento',
    'categorias_hacienda',
    'potreros',
    'categorias_gasto',
    'precios_referencia',
    'tipo_cambio',
    'movimientos_hacienda',
    'prenez',
    'destete',
    'ventas',
    'pagos_recibidos',
    'compras',
    'gastos'
  ];
begin
  foreach t in array tablas loop
    execute format(
      'create trigger %I before update on public.%I
         for each row execute function public.lww_guard()',
      t || '_lww', t
    );

    execute format(
      'create index %I on public.%I (updated_at desc)',
      t || '_updated_at_idx', t
    );
  end loop;
end;
$bloque$;

-- =============================================================================
-- 7. RLS
-- =============================================================================
--
--   padre -> select, insert, update en todas las tablas
--   tio   -> select en todas las tablas, sin excepción
--
-- Nadie tiene DELETE: el borrado es lógico (update deleted_at), así se
-- sincroniza como cualquier otra edición y respeta el LWW.

do $bloque$
declare
  t text;
  tablas text[] := array[
    'perfiles',
    'establecimiento',
    'categorias_hacienda',
    'potreros',
    'categorias_gasto',
    'precios_referencia',
    'tipo_cambio',
    'movimientos_hacienda',
    'prenez',
    'destete',
    'ventas',
    'pagos_recibidos',
    'compras',
    'gastos'
  ];
begin
  foreach t in array tablas loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);

    -- Lectura: padre y tío por igual.
    execute format(
      'create policy %I on public.%I
         for select to authenticated
         using (public.es_usuario_conocido())',
      t || '_select', t
    );

    -- Escritura: solo padre.
    execute format(
      'create policy %I on public.%I
         for insert to authenticated
         with check (public.es_padre())',
      t || '_insert', t
    );

    execute format(
      'create policy %I on public.%I
         for update to authenticated
         using (public.es_padre())
         with check (public.es_padre())',
      t || '_update', t
    );
  end loop;
end;
$bloque$;

-- =============================================================================
-- 8. Grants a nivel tabla
-- =============================================================================
--
-- RLS filtra FILAS, pero la policy ni se evalua si falta el GRANT de base. Van
-- explicitos para no depender de lo que Supabase deje por default al crear las
-- tablas como owner.
--
-- El grant es a proposito mas ancho que la policy: "authenticated" puede
-- INSERT/UPDATE a nivel tabla, y RLS es la barrera real que deja pasar solo a
-- padre. Efecto buscado: un INSERT del tio falla con error de RLS (fila
-- rechazada, ruidoso), no en silencio.
--
-- DELETE no se otorga a nadie: el borrado es logico (update deleted_at).

grant usage on schema public to authenticated;
grant select, insert, update on all tables in schema public to authenticated;
revoke delete, truncate on all tables in schema public from authenticated;

-- El rol anon no toca nada.
revoke all on all tables in schema public from anon;
revoke all on schema public from anon;

-- =============================================================================
-- Pendiente fase 2 (deliberadamente NO implementado acá)
-- =============================================================================
--
-- Validar que la suma de pagos_recibidos no supere ventas.total. Va como aviso
-- en la app, no como CHECK/trigger en la base: un trigger que sume podria
-- rechazar una fila legitima cargada offline, cuando el celular todavia no
-- tiene el contexto completo de la venta. Rechazar en el borde de sync es
-- justo lo que no queremos.
