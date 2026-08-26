-- =============================================================================
-- La Media Luna — cotizaciones por fuente
-- =============================================================================
--
-- `tipo_cambio` guardaba un solo valor por fecha, como si "el dólar" fuera uno
-- solo. En Argentina no lo es: el mismo día el mayorista está en 1.500 y el
-- contado con liquidación en 1.600. Un 6% de diferencia sobre el resultado de
-- un ejercicio es la diferencia entre un año bueno y uno mediocre.
--
-- Se guardan todas las cotizaciones que publica dolarapi.com y cada una con su
-- nombre. Cuál se usa para convertir es una decisión del negocio, no un dato
-- del mercado, y queda escrita en el código (hoy: mayorista, que es el que
-- rige la exportación de carne y el que mira un consignatario).

alter table public.tipo_cambio
  add column fuente text not null default 'mayorista'
    check (fuente in (
      'oficial', 'blue', 'bolsa', 'contadoconliqui',
      'mayorista', 'cripto', 'tarjeta'
    )),
  add column compra numeric check (compra is null or compra > 0),
  add column actualizado_at timestamptz;

comment on column public.tipo_cambio.valor_ars_usd is
  'Punta vendedora: los pesos que hay que poner para comprar un dólar. Es la que corresponde para reexpresar un resultado en pesos a dólares.';

comment on column public.tipo_cambio.fuente is
  'Casa de cambio según dolarapi.com. La app convierte con la que declara lib/tipo-cambio.ts.';

comment on column public.tipo_cambio.actualizado_at is
  'Cuándo se movió la cotización según la fuente, no cuándo la guardamos: sirve para saber si el dato está fresco un lunes a la mañana.';

-- Una cotización por fecha y fuente. Es lo que hace que sincronizar dos veces
-- el mismo día actualice en vez de duplicar.
create unique index tipo_cambio_fecha_fuente_idx
  on public.tipo_cambio (fecha, fuente)
  where deleted_at is null;

-- El esquema original tenía un índice único por fecha sola: asumía un solo
-- dólar por día. Con varias casas por fecha, rechaza la segunda cotización del
-- mismo día. Lo reemplaza el de arriba, que es (fecha, fuente).
drop index if exists public.tipo_cambio_fecha_key;
