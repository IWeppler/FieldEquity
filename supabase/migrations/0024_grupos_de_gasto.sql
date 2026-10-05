-- =============================================================================
-- Grupos de gasto
-- =============================================================================
--
-- Veinticinco rubros eran demasiados para elegir al cargar un egreso, y varios
-- se pisaban (provista, hotelería y viáticos; asesor contable y asesoramiento
-- externo). Cada rubro pasa a pertenecer a un grupo corto, que es lo que se
-- elige y lo que se muestra. Los rubros quedan como detalle: nada de lo ya
-- cargado cambia de rubro.
--
-- Lo que no entra en ningún grupo va a "Otros", con el concepto escrito.

alter table public.categorias_gasto
  add column if not exists grupo text;

comment on column public.categorias_gasto.grupo is
  'Grupo corto que se elige al cargar un egreso y se muestra en los reportes. El rubro queda como detalle.';

insert into public.categorias_gasto (nombre, tipo, naturaleza, descripcion)
select 'Otros', 'variable', 'operativo', 'Lo que no entra en otro grupo. Se aclara en el concepto.'
where not exists (
  select 1 from public.categorias_gasto where nombre = 'Otros' and deleted_at is null
);

update public.categorias_gasto set grupo = case nombre
  when 'Personal' then 'Personal y sueldos'
  when 'Sueldo dirección' then 'Personal y sueldos'
  when 'Alimentación' then 'Alimentación y pasturas'
  when 'Cultivos y praderas' then 'Alimentación y pasturas'
  when 'Sanidad' then 'Sanidad'
  when 'Combustible' then 'Combustible y mantenimiento'
  when 'Mantenimiento' then 'Combustible y mantenimiento'
  when 'Viáticos' then 'Viáticos'
  when 'Provista' then 'Viáticos'
  when 'Hotelería' then 'Viáticos'
  when 'Impuestos' then 'Impuestos, seguros y bancos'
  when 'Seguros y patentes' then 'Impuestos, seguros y bancos'
  when 'Bancarios' then 'Impuestos, seguros y bancos'
  when 'Asesor contable' then 'Profesionales y administración'
  when 'Asesoramiento externo' then 'Profesionales y administración'
  when 'Administración' then 'Profesionales y administración'
  when 'Oficina' then 'Profesionales y administración'
  when 'Inversiones' then 'Inversiones'
  when 'Compra de reproductores' then 'Inversiones'
  when 'Retiros de la familia' then 'Retiros de la familia'
  else 'Otros'
end
where deleted_at is null;
