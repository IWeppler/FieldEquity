-- =============================================================================
-- La Media Luna — nomenclatura de roles
-- =============================================================================
--
-- "padre"/"tio" pasan a ser "administrador"/"inversor" en todo el sistema:
-- valores de la columna rol, nombres de función y policies.
--
-- Nota sobre es_inversor(): la función vieja que reemplaza se llamaba
-- es_usuario_conocido() y devolvía true para LOS DOS roles, porque la usaba la
-- policy de lectura. Con el nombre nuevo eso sería mentira, así que
-- es_inversor() significa exactamente rol = 'inversor' y las policies de
-- lectura piden `es_administrador() or es_inversor()`. Mismo comportamiento,
-- nombres que no engañan.

-- -----------------------------------------------------------------------------
-- 1. Valores de rol
-- -----------------------------------------------------------------------------

alter table public.perfiles alter column rol drop default;

do $bloque$
declare
  c text;
begin
  select con.conname into c
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace n on n.oid = rel.relnamespace
  where n.nspname = 'public'
    and rel.relname = 'perfiles'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) ilike '%rol%';

  if c is not null then
    execute format('alter table public.perfiles drop constraint %I', c);
  end if;
end;
$bloque$;

update public.perfiles set rol = 'administrador' where rol = 'padre';
update public.perfiles set rol = 'inversor'      where rol = 'tio';

alter table public.perfiles
  add constraint perfiles_rol_check
  check (rol in ('administrador', 'inversor'));

alter table public.perfiles alter column rol set default 'inversor';

comment on table public.perfiles is
  'Mapea auth.users -> rol. Los usuarios nuevos entran como "inversor" (solo lectura) hasta que se los promueva a "administrador" a mano.';

-- -----------------------------------------------------------------------------
-- 2. Funciones nuevas
-- -----------------------------------------------------------------------------

create or replace function public.es_administrador()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select public.rol_actual() = 'administrador'
$fn$;

create or replace function public.es_inversor()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select public.rol_actual() = 'inversor'
$fn$;

revoke execute on function public.es_administrador() from public, anon;
revoke execute on function public.es_inversor() from public, anon;
grant execute on function public.es_administrador() to authenticated;
grant execute on function public.es_inversor() to authenticated;

-- -----------------------------------------------------------------------------
-- 3. Policies apuntando a las funciones nuevas
-- -----------------------------------------------------------------------------
--
--   administrador -> select, insert, update en todas las tablas
--   inversor      -> select en todas las tablas, sin excepción
--
-- El UPDATE conserva la forma ruidosa de 0002: el inversor entra por el USING
-- y lo rechaza el WITH CHECK, así recibe 42501 en vez de "0 filas afectadas".

do $bloque$
declare
  t text;
  tablas text[] := array[
    'perfiles','establecimiento','categorias_hacienda','potreros','categorias_gasto',
    'precios_referencia','tipo_cambio','movimientos_hacienda','prenez','destete',
    'ventas','pagos_recibidos','compras','gastos'
  ];
begin
  foreach t in array tablas loop
    execute format('drop policy if exists %I on public.%I', t || '_select', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert', t);
    execute format('drop policy if exists %I on public.%I', t || '_update', t);

    execute format(
      'create policy %I on public.%I for select to authenticated
         using (public.es_administrador() or public.es_inversor())',
      t || '_select', t);

    execute format(
      'create policy %I on public.%I for insert to authenticated
         with check (public.es_administrador())',
      t || '_insert', t);

    execute format(
      'create policy %I on public.%I for update to authenticated
         using (public.es_administrador() or public.es_inversor())
         with check (public.es_administrador())',
      t || '_update', t);
  end loop;
end;
$bloque$;

-- -----------------------------------------------------------------------------
-- 4. Fuera las viejas
-- -----------------------------------------------------------------------------

drop function if exists public.es_padre();
drop function if exists public.es_usuario_conocido();
