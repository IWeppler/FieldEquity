-- =============================================================================
-- La Media Luna — roles propietario e IT
-- =============================================================================
--
-- Hasta acá había dos roles: administrador (escribe) e inversor (solo lee).
-- Entran dos más, que son personas concretas del proyecto:
--
--   propietario — el dueño del campo. Escribe: carga y corrige sus datos.
--   it          — quien mantiene el sistema. Escribe: sin eso no puede
--                 arreglar una importación mal cargada ni sembrar catálogos.
--
-- Los cuatro roles son dos permisos. En vez de repetir la lista de roles que
-- escriben en las 15 policies, se concentra en es_administrador(): la función
-- pasa a significar "puede escribir" y las policies quedan igual que estaban.
-- Cuando aparezca un rol que escriba solo algunas tablas, ahí sí habrá que
-- partirla —- hoy sería complejidad sin caso de uso.

-- -----------------------------------------------------------------------------
-- 1. Valores de rol
-- -----------------------------------------------------------------------------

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

alter table public.perfiles
  add constraint perfiles_rol_check
  check (rol in ('administrador', 'propietario', 'it', 'inversor'));

comment on column public.perfiles.rol is
  'administrador, propietario e it escriben; inversor solo lee. El permiso lo resuelve es_administrador().';

-- -----------------------------------------------------------------------------
-- 2. Quién escribe
-- -----------------------------------------------------------------------------

create or replace function public.es_administrador()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select public.rol_actual() in ('administrador', 'propietario', 'it')
$fn$;

-- es_inversor() no cambia: sigue significando exactamente rol = 'inversor', y
-- las policies de lectura piden `es_administrador() or es_inversor()`, que
-- ahora cubre los cuatro roles.
