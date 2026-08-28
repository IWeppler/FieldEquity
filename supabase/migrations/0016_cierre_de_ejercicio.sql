-- =============================================================================
-- Cierre de ejercicio y reconciliación
-- =============================================================================
--
-- El cierre guarda el resultado de cada campaña calculado SIEMPRE con la misma
-- definición. Eso es lo que arregla el problema de comparar cosas
-- incomparables: hasta ahora los retornos históricos venían de otra época y
-- otra fórmula —- algunos medidos en pesos, otros solo sobre la operación —- y
-- convivían en la misma pantalla con el retorno de hoy.
--
-- Cerrar no congela: se puede volver a correr y recalcula con lo que haya
-- cargado. Lo que queda escrito es a qué números llegó y cuándo.
--
-- El ajuste de existencias guarda de qué conteo salió: un ajuste sin origen es
-- un número que apareció solo, y esos son los que nadie puede defender tres
-- años después.

alter table public.ejercicios
  add column if not exists valor_campo_final numeric(14, 2)
    check (valor_campo_final is null or valor_campo_final >= 0),
  add column if not exists hacienda_final numeric(14, 2)
    check (hacienda_final is null or hacienda_final >= 0),
  add column if not exists ventas numeric(14, 2),
  add column if not exists gasto_operativo numeric(14, 2),
  add column if not exists retiros numeric(14, 2),
  add column if not exists kilos_vendidos numeric(14, 2),
  add column if not exists resultado numeric(14, 2),
  add column if not exists retorno numeric(8, 5),
  add column if not exists cerrado_por uuid references auth.users (id),
  add column if not exists cerrado_en timestamptz;

comment on column public.ejercicios.resultado is
  'Resultado de la OPERACIÓN del ejercicio: ventas menos gasto operativo más variación de hacienda. Sin retiros y sin apreciación de la tierra.';
comment on column public.ejercicios.retorno is
  'Retorno TOTAL sobre el capital de apertura: resultado de la operación más apreciación de la tierra. Todos los ejercicios se recalculan con esta misma definición.';
comment on column public.ejercicios.cerrado_en is
  'Cuándo se corrió el cierre. Un ejercicio cerrado se puede volver a cerrar: recalcula con lo que haya cargado.';

alter table public.movimientos_hacienda
  add column if not exists existencia_id uuid references public.existencias (id);

comment on column public.movimientos_hacienda.existencia_id is
  'El conteo que originó este ajuste. Un ajuste sin origen es un número que apareció solo.';
