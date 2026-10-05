-- =============================================================================
-- Cambio de categoría
-- =============================================================================
--
-- Un ternero que pasa a novillito, una vaquillona que entra al rodeo como vaca:
-- no nace ni muere nadie, pero el conteo por categoría cambia. Sin este tipo,
-- la única forma de reflejarlo era un "ajuste", que esconde lo que pasó.
--
-- Se guarda como dos filas con el mismo `grupo`: la baja en la categoría de
-- origen (negativa) y el alta en la de destino (positiva). El total del campo
-- no cambia.

alter table public.movimientos_hacienda
  drop constraint movimientos_hacienda_tipo_check;

alter table public.movimientos_hacienda
  add constraint movimientos_hacienda_tipo_check check (tipo in (
    'nacimiento', 'compra', 'venta', 'muerte', 'traslado', 'ajuste',
    'recategorizacion'));

alter table public.movimientos_hacienda
  add column if not exists grupo uuid;

comment on column public.movimientos_hacienda.grupo is
  'Une las dos filas de un cambio de categoría (baja en origen, alta en destino).';
