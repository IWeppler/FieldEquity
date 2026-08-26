-- =============================================================================
-- Lo que faltaba para que las pantallas puedan leer de la base
-- =============================================================================
--
-- Hasta acá la importación escribía en Supabase y ninguna pantalla leía de ahí:
-- se podían cargar cinco años y no cambiaba un solo número. Esta migración
-- agrega las tres piezas que faltaban para cerrar ese circuito.
--
--   1. `existencias`: el stock no se puede derivar solo de los movimientos si
--      nadie cargó nunca un punto de partida. Un conteo es un hecho con fecha,
--      igual que una venta.
--   2. `moneda` en toda operación: el schema decía "pesos" en un comentario y
--      la app calculaba en dólares. Dos verdades sobre la misma columna es
--      exactamente el dato mal mapeado que duele después de importar la
--      historia. Ahora cada fila dice en qué moneda está.
--   3. `parametros_sistema`: el criterio de conversión y la renta de referencia
--      vivían en `establecimiento`, que tiene UNA FILA POR CAMPO. Dos campos,
--      dos criterios posibles, y el código leía "el primero". Son decisiones
--      del negocio, no de cada campo.

-- -----------------------------------------------------------------------------
-- 1. Existencias: el conteo, con fecha
-- -----------------------------------------------------------------------------

create table if not exists public.existencias (
  id            uuid primary key default gen_random_uuid(),
  fecha         date not null,
  categoria_id  uuid not null references public.categorias_hacienda (id),
  /* Opcional a propósito: el dueño no lleva cuántas cabezas hay en cada
     potrero, y obligarlo es inventar un dato que después nadie mantiene. */
  potrero_id    uuid references public.potreros (id),
  cabezas       integer not null check (cabezas >= 0),
  peso_promedio numeric(8, 2) check (peso_promedio is null or peso_promedio > 0),
  /* `apertura` es el saldo con el que arranca un ejercicio; `conteo` es una
     recorrida; `cierre` es la foto final. La reconciliación compara el conteo
     contra lo que dicen los movimientos. */
  tipo          text not null default 'conteo'
                check (tipo in ('apertura', 'conteo', 'cierre')),
  nota          text,
  importacion_id uuid references public.importaciones (id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  synced_at     timestamptz,
  deleted_at    timestamptz
);

comment on table public.existencias is
  'Conteos de hacienda con fecha. Sin un punto de partida cargado, los movimientos no alcanzan para saber cuántas cabezas hay.';

create index if not exists existencias_fecha_idx
  on public.existencias (fecha desc)
  where deleted_at is null;

create trigger existencias_lww
  before update on public.existencias
  for each row execute function public.lww_guard();

alter table public.existencias enable row level security;

create policy existencias_select on public.existencias
  for select to authenticated
  using (public.es_administrador() or public.es_inversor());

create policy existencias_insert on public.existencias
  for insert to authenticated
  with check (public.es_administrador());

create policy existencias_update on public.existencias
  for update to authenticated
  using (public.es_administrador() or public.es_inversor())
  with check (public.es_administrador());

-- -----------------------------------------------------------------------------
-- 2. En qué moneda está cada importe
-- -----------------------------------------------------------------------------

alter table public.ventas
  add column if not exists moneda text not null default 'USD'
    check (moneda in ('ARS', 'USD'));
alter table public.compras
  add column if not exists moneda text not null default 'USD'
    check (moneda in ('ARS', 'USD'));
alter table public.gastos
  add column if not exists moneda text not null default 'USD'
    check (moneda in ('ARS', 'USD'));
alter table public.pagos_recibidos
  add column if not exists moneda text not null default 'USD'
    check (moneda in ('ARS', 'USD'));

comment on column public.ventas.moneda is
  'Moneda del importe guardado. USD es el canónico del sistema; ARS solo cuando se cargó en pesos y tipo_cambio_snapshot dice a cuánto.';
comment on column public.compras.moneda is 'Ver ventas.moneda.';
comment on column public.gastos.moneda is 'Ver ventas.moneda.';
comment on column public.pagos_recibidos.moneda is 'Ver ventas.moneda.';

comment on column public.ventas.total is
  'Importe en la moneda que declara la columna `moneda`. No asumir pesos.';
comment on column public.compras.total is
  'Importe en la moneda que declara la columna `moneda`. No asumir pesos.';
comment on column public.gastos.monto is
  'Importe en la moneda que declara la columna `moneda`. No asumir pesos.';

-- -----------------------------------------------------------------------------
-- 3. Los parámetros que son del negocio y no de cada campo
-- -----------------------------------------------------------------------------

create table if not exists public.parametros_sistema (
  /* Una sola fila, garantizada por el unique: no puede haber dos criterios de
     conversión conviviendo. */
  unico       boolean primary key default true check (unico),
  fuente_conversion text not null default 'oficial'
    check (fuente_conversion in ('oficial', 'blue')),
  renta_referencia_usd_ha numeric(10, 2)
    check (renta_referencia_usd_ha is null or renta_referencia_usd_ha >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  synced_at   timestamptz,
  deleted_at  timestamptz
);

comment on table public.parametros_sistema is
  'Fila única. Decisiones que valen para todo el sistema: con qué dólar se convierte y contra qué renta se compara producir.';

create trigger parametros_sistema_lww
  before update on public.parametros_sistema
  for each row execute function public.lww_guard();

alter table public.parametros_sistema enable row level security;

create policy parametros_select on public.parametros_sistema
  for select to authenticated
  using (public.es_administrador() or public.es_inversor());

create policy parametros_insert on public.parametros_sistema
  for insert to authenticated
  with check (public.es_administrador());

create policy parametros_update on public.parametros_sistema
  for update to authenticated
  using (public.es_administrador() or public.es_inversor())
  with check (public.es_administrador());

-- Se lleva lo que ya estaba elegido en el primer campo, que es lo que el código
-- venía leyendo.
insert into public.parametros_sistema (unico, fuente_conversion, renta_referencia_usd_ha)
select true, coalesce(e.fuente_conversion, 'oficial'), e.renta_referencia_usd_ha
  from public.establecimiento e
 where e.deleted_at is null
 order by e.created_at
 limit 1
on conflict (unico) do nothing;

insert into public.parametros_sistema (unico) values (true)
on conflict (unico) do nothing;

alter table public.establecimiento
  drop column if exists fuente_conversion,
  drop column if exists renta_referencia_usd_ha;
