-- =============================================================================
-- La Media Luna — endurecimiento de RLS y funciones
-- Seguimiento de 0001. Tres cosas:
--   1. UPDATE del tio: que falle ruidoso en vez de afectar 0 filas en silencio.
--   2. search_path fijo en lww_guard.
--   3. Sacar las funciones del alcance de RPC publico.
-- =============================================================================

-- =============================================================================
-- 1. UPDATE ruidoso
-- =============================================================================
--
-- Antes: using (es_padre()) -> el tio ni "ve" la fila para actualizarla, la
-- query devuelve 0 filas y PostgREST responde 204. La app le muestra "guardado"
-- y la base no cambio nada. Silencioso y enganoso.
--
-- Ahora: using (es_usuario_conocido()) deja que la fila entre al UPDATE, y
-- with check (es_padre()) la rechaza al escribirla -> 42501, error de verdad.
--
-- La lectura no se afloja: el tio ya podia ver esas filas por la policy de
-- SELECT. Lo unico que cambia es que ahora su escritura explota en vez de
-- evaporarse.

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
    execute format('drop policy %I on public.%I', t || '_update', t);
    execute format(
      'create policy %I on public.%I for update to authenticated
         using (public.es_usuario_conocido())
         with check (public.es_padre())', t || '_update', t);
  end loop;
end;
$bloque$;

-- =============================================================================
-- 2. search_path fijo en lww_guard
-- =============================================================================
--
-- No es SECURITY DEFINER, pero corre en cada UPDATE de las 14 tablas y no
-- referencia ningun objeto propio: no hay motivo para dejarle el search_path
-- del que llama.

create or replace function public.lww_guard()
returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $fn$
begin
  if new.updated_at is null then
    new.updated_at := now();
  end if;

  -- Escritura vieja: se ignora, gana la fila que ya esta.
  if new.updated_at < old.updated_at then
    return old;
  end if;

  -- created_at es inmutable.
  new.created_at := old.created_at;

  return new;
end;
$fn$;

-- =============================================================================
-- 3. Funciones fuera del RPC publico
-- =============================================================================
--
-- Todo lo que vive en el schema public queda expuesto como /rest/v1/rpc/<fn>.
-- rol_actual / es_padre / es_usuario_conocido tienen que seguir siendo
-- ejecutables por "authenticated": las policies las evaluan con los privilegios
-- de quien consulta. Solo les sacamos PUBLIC y anon.

revoke all on function public.rol_actual() from public;
revoke all on function public.es_padre() from public;
revoke all on function public.es_usuario_conocido() from public;

grant execute on function public.rol_actual() to authenticated;
grant execute on function public.es_padre() to authenticated;
grant execute on function public.es_usuario_conocido() to authenticated;

-- lww_guard es funcion de trigger: nadie la llama a mano.
revoke all on function public.lww_guard() from public;

-- handle_new_user tampoco: la dispara el insert en auth.users, que corre como
-- supabase_auth_admin. Ese es el unico que necesita EXECUTE, y sin el se rompe
-- el alta de usuarios.
revoke all on function public.handle_new_user() from public;

do $bloque$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.handle_new_user() to supabase_auth_admin;
  end if;
end;
$bloque$;
