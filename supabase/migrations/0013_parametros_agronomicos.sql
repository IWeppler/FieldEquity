-- Los dos parámetros que desbloquean toda la agronomía.
--
-- Sin peso promedio por categoría no hay kilos de inventario, y sin kilos de
-- inventario no hay PRODUCCIÓN: un campo puede vender poco y haber producido
-- muchísimo porque retuvo hacienda. Kilos vendidos no es producción.
--
-- Sin coeficiente de equivalente vaca no hay carga animal, que es lo que
-- distingue un campo bien manejado de uno que solo tiene mucha hacienda encima.
--
-- Los dos son editables a propósito: los valores por defecto son de referencia
-- (INTA), y el peso real de un ganado lo sabe quien lo mira todos los días.

alter table public.categorias_hacienda
  add column if not exists peso_promedio_kg numeric(8, 2)
    check (peso_promedio_kg is null or peso_promedio_kg > 0),
  add column if not exists equivalente_vaca numeric(5, 3)
    check (equivalente_vaca is null or equivalente_vaca > 0);

comment on column public.categorias_hacienda.peso_promedio_kg is
  'Peso vivo promedio de la categoría. Convierte cabezas en kilos cuando la pesada real no está cargada.';
comment on column public.categorias_hacienda.equivalente_vaca is
  'EV: consumo de la categoría medido contra una vaca de cría de 400 kg que desteta. Base de la carga animal.';

-- Lo que rendiría la tierra alquilada, para la única pregunta estructural que
-- tiene un inversor: ¿conviene producir o alquilar?
alter table public.establecimiento
  add column if not exists renta_referencia_usd_ha numeric(10, 2)
    check (renta_referencia_usd_ha is null or renta_referencia_usd_ha >= 0);

comment on column public.establecimiento.renta_referencia_usd_ha is
  'Renta de referencia de la zona, en USD por hectárea por año. Es contra esto que se compara el margen bruto por hectárea.';
