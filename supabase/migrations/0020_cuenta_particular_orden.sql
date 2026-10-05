-- =============================================================================
-- Orden de la planilla en la cuenta particular
-- =============================================================================
--
-- El saldo que arrastra la planilla sigue el orden de las FILAS, no el de las
-- fechas: hay movimientos cargados tarde, fechas mal tipeadas (17/02/1904) y un
-- importe sin fecha al final. Sin el número de fila no se puede reconstruir el
-- saldo corrido ni mostrar en qué renglón empieza una diferencia.

alter table public.cuenta_corriente_socio
  add column if not exists fila_planilla integer;

comment on column public.cuenta_corriente_socio.fila_planilla is
  'Número de fila en la planilla de origen. Ordena el saldo corrido; la fecha no alcanza.';
