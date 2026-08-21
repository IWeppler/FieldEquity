-- =============================================================================
-- La Media Luna — revocar EXECUTE directo sobre las funciones
-- =============================================================================
--
-- Corrige el punto 3 de 0002, que no tuvo efecto. Los "revoke ... from public"
-- eran no-ops: Supabase tiene un ALTER DEFAULT PRIVILEGES que otorga EXECUTE
-- DIRECTO a anon / authenticated / service_role sobre cada funcion nueva del
-- schema public. En pg_proc.proacl se ve como "anon=X/postgres", no heredado
-- de PUBLIC, asi que revocarle a PUBLIC no le saca nada a nadie.
--
-- Hay que nombrar a cada rol.

-- Funciones de rol: las policies las evaluan con los privilegios de quien
-- consulta, asi que "authenticated" tiene que conservar EXECUTE. anon no.
revoke execute on function public.rol_actual() from anon;
revoke execute on function public.es_padre() from anon;
revoke execute on function public.es_usuario_conocido() from anon;

-- Funciones de trigger: nadie las llama a mano por RPC.
revoke execute on function public.lww_guard() from anon, authenticated;

-- El insert en auth.users corre como supabase_auth_admin, que conserva su
-- grant explicito de 0002. Ni anon ni authenticated necesitan esta.
revoke execute on function public.handle_new_user() from anon, authenticated;
