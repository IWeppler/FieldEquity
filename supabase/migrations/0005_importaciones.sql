-- =============================================================================
-- La Media Luna — importaciones por lote y apertura fijo/variable del gasto
-- =============================================================================
--
-- Dos cosas que pide el hub de importación:
--
--   1. Todo lo que entra por planilla entra COMO LOTE. Cada fila importada
--      apunta a su importación, así revertir es una operación de un paso y no
--      una arqueología de "cuáles de estas 340 filas subí ayer".
--
--   2. El gasto se abre en fijo y variable. El fijo corre aunque no se venda
--      una sola cabeza; el variable sigue al ganado. Sin esa apertura, el total
--      de gastos no dice cuánto aguanta un año malo.
--
-- Lo que NO se guarda acá: la vista previa. Mientras el Administrador revisa el
-- archivo antes de confirmar, las filas viven en el cliente. Recién al
-- confirmar se escribe el lote y sus filas, en una sola transacción del lado
-- de la app. Una previa a medio confirmar en la base es un estado que después
-- hay que limpiar a mano.

-- =============================================================================
-- 1. El lote
-- =============================================================================

create table public.importaciones (
  id            uuid primary key default gen_random_uuid(),
  tipo          text not null check (tipo in (
                  'ventas', 'compras', 'gastos',
                  'movimientos', 'prenez', 'destete'
                )),
  archivo       text not null,
  filas         integer not null default 0 check (filas >= 0),
  estado        text not null default 'confirmada'
                  check (estado in ('confirmada', 'revertida')),
  importado_por uuid references auth.users (id),
  nota          text,
  revertida_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  synced_at     timestamptz,
  deleted_at    timestamptz
);

comment on table public.importaciones is
  'Un archivo subido por el hub de importación. Las filas de datos apuntan acá por importacion_id, y revertir el lote las borra en bloque.';

comment on column public.importaciones.archivo is
  'Nombre del archivo tal como lo subió el Administrador. Es lo único con lo que reconoce el lote una semana después.';

comment on column public.importaciones.filas is
  'Cuántas filas se escribieron al confirmar. Sirve para chequear contra el conteo real: si no coinciden, algo se borró por fuera del lote.';

create trigger importaciones_lww
  before update on public.importaciones
  for each row execute function public.lww_guard();

alter table public.importaciones enable row level security;

create policy importaciones_select on public.importaciones
  for select to authenticated
  using (public.es_administrador() or public.es_inversor());

create policy importaciones_insert on public.importaciones
  for insert to authenticated
  with check (public.es_administrador());

create policy importaciones_update on public.importaciones
  for update to authenticated
  using (public.es_administrador() or public.es_inversor())
  with check (public.es_administrador());

-- =============================================================================
-- 2. De qué lote vino cada fila
-- =============================================================================
--
-- Nullable a propósito: lo cargado a mano desde la app no tiene lote, y eso
-- está bien —- es justamente lo que la reversión NO tiene que tocar.

do $bloque$
declare
  t text;
  tablas text[] := array[
    'ventas', 'compras', 'gastos', 'movimientos_hacienda', 'prenez', 'destete'
  ];
begin
  foreach t in array tablas loop
    execute format(
      'alter table public.%I
         add column importacion_id uuid references public.importaciones (id)',
      t);

    -- El índice es para la reversión y para el conteo por lote, que son las
    -- dos únicas consultas que filtran por esta columna.
    execute format(
      'create index %I on public.%I (importacion_id) where importacion_id is not null',
      t || '_importacion_idx', t);
  end loop;
end;
$bloque$;

-- =============================================================================
-- 3. Revertir un lote
-- =============================================================================
--
-- Borrado lógico, no físico: `deleted_at` es como borra todo el resto del
-- sistema, y un lote revertido por error se puede volver a mirar.
--
-- SECURITY INVOKER (el default): corre con los permisos de quien llama, así
-- que las policies siguen decidiendo. Un inversor que la invoque no actualiza
-- ninguna fila.

create or replace function public.revertir_importacion(p_importacion_id uuid)
returns integer
language plpgsql
set search_path = public, pg_temp
as $fn$
declare
  t text;
  tablas text[] := array[
    'ventas', 'compras', 'gastos', 'movimientos_hacienda', 'prenez', 'destete'
  ];
  borradas integer := 0;
  parciales integer;
begin
  foreach t in array tablas loop
    execute format(
      'update public.%I
          set deleted_at = now()
        where importacion_id = $1
          and deleted_at is null', t)
      using p_importacion_id;
    get diagnostics parciales = row_count;
    borradas := borradas + parciales;
  end loop;

  update public.importaciones
     set estado = 'revertida',
         revertida_at = now()
   where id = p_importacion_id
     and estado = 'confirmada';

  return borradas;
end;
$fn$;

-- Igual que las demás funciones del sistema: nada de RPC anónimo.
revoke execute on function public.revertir_importacion(uuid) from anon;

-- =============================================================================
-- 4. Gasto fijo y gasto variable
-- =============================================================================
--
-- La clasificación vive en el rubro, que es donde no cambia: los sueldos son
-- fijos siempre. `gastos.tipo` queda como excepción puntual —- nulo significa
-- "lo que diga el rubro" —- para el caso raro del gasto de un rubro variable
-- que en realidad fue estructural, sin tener que inventar un rubro nuevo.

alter table public.categorias_gasto
  add column tipo text not null default 'variable'
    check (tipo in ('fijo', 'variable'));

comment on column public.categorias_gasto.tipo is
  'Fijo: corre aunque no se venda una cabeza (personal, mantenimiento). Variable: sigue al ganado (sanidad, alimentación, combustible).';

alter table public.gastos
  add column tipo text check (tipo in ('fijo', 'variable'));

comment on column public.gastos.tipo is
  'Excepción puntual. Nulo = hereda el tipo del rubro, que es el caso normal.';
