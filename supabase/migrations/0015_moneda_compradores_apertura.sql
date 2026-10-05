-- =============================================================================
-- Fase 0: los cimientos que no se ven pero bloquean todo
-- =============================================================================
--
--   1. La moneda deja de ser ambigua. Cada operación guarda el monto TAL CUAL
--      se pactó, en `moneda_original`, con su `tipo_cambio_snapshot` y la casa
--      con la que se convirtió. Pesos y dólares se derivan de ahí y NUNCA se
--      recalculan con el cambio de hoy: una venta de marzo valuada al dólar de
--      agosto es un número que no existió nunca.
--
--      El check es la parte que importa: una fila en pesos sin cotización no se
--      va a poder convertir nunca más. Mejor que la carga falle hoy a que el
--      dato quede mudo para siempre.
--
--   2. Compradores como catálogo. Como texto libre, "Frigorifico Rioplatense" y
--      "Frig. Rioplatense" son dos clientes distintos, y la concentración de
--      comprador —- que es riesgo de crédito —- miente.
--
--   3. El capital de apertura de cada ejercicio. Sin tasación inicial no se
--      puede separar el retorno de la gestión del de la tierra; sin hacienda
--      inicial no hay producción, porque no hay contra qué medir la variación.
--
--   4. Receptividad del campo. Un solo número para todo el establecimiento:
--      convierte "0,83 EV/ha" en "se usa el X% de lo que aguanta", que es la
--      lectura que sirve. Por potrero queda para cuando alguien quiera cargarlo.

alter table public.ventas rename column moneda to moneda_original;
alter table public.compras rename column moneda to moneda_original;
alter table public.gastos rename column moneda to moneda_original;
alter table public.pagos_recibidos rename column moneda to moneda_original;

comment on column public.ventas.moneda_original is
  'La moneda en que ocurrió la operación. El monto se guarda TAL CUAL se pactó; pesos y dólares se derivan con tipo_cambio_snapshot, nunca con el cambio de hoy.';
comment on column public.compras.moneda_original is 'Ver ventas.moneda_original.';
comment on column public.gastos.moneda_original is 'Ver ventas.moneda_original.';
comment on column public.pagos_recibidos.moneda_original is 'Ver ventas.moneda_original.';

alter table public.ventas add constraint ventas_pesos_con_cambio
  check (moneda_original <> 'ARS' or tipo_cambio_snapshot is not null);
alter table public.compras add constraint compras_pesos_con_cambio
  check (moneda_original <> 'ARS' or tipo_cambio_snapshot is not null);
alter table public.gastos add constraint gastos_pesos_con_cambio
  check (moneda_original <> 'ARS' or tipo_cambio_snapshot is not null);
alter table public.pagos_recibidos add constraint pagos_pesos_con_cambio
  check (moneda_original <> 'ARS' or tipo_cambio_snapshot is not null);

create table if not exists public.compradores (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  tipo        text not null default 'frigorifico'
              check (tipo in ('frigorifico', 'consignataria', 'remate', 'particular')),
  cuit        text,
  nota        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  synced_at   timestamptz,
  deleted_at  timestamptz
);

comment on table public.compradores is
  'Quién compra. Como texto libre en cada venta, "Frigorifico Rioplatense" y "Frig. Rioplatense" son dos clientes distintos y la concentración de comprador miente.';

create unique index if not exists compradores_nombre_idx
  on public.compradores (lower(nombre)) where deleted_at is null;

create trigger compradores_lww before update on public.compradores
  for each row execute function public.lww_guard();

alter table public.compradores enable row level security;

create policy compradores_select on public.compradores for select to authenticated
  using (public.es_administrador() or public.es_inversor());
create policy compradores_insert on public.compradores for insert to authenticated
  with check (public.es_administrador());
create policy compradores_update on public.compradores for update to authenticated
  using (public.es_administrador() or public.es_inversor())
  with check (public.es_administrador());

alter table public.ventas
  add column if not exists comprador_id uuid references public.compradores (id);

comment on column public.ventas.comprador_id is
  'El comprador del catálogo. `comprador` (texto) queda como lo que decía la planilla original.';

alter table public.ejercicios
  add column if not exists valor_campo_inicial numeric(14, 2)
    check (valor_campo_inicial is null or valor_campo_inicial >= 0),
  add column if not exists hacienda_inicial numeric(14, 2)
    check (hacienda_inicial is null or hacienda_inicial >= 0);

comment on column public.ejercicios.valor_campo_inicial is
  'Tasación de la tierra al ABRIR el ejercicio. Sin esto no se puede separar cuánto rindió la gestión de cuánto se apreció la tierra sola.';
comment on column public.ejercicios.hacienda_inicial is
  'Valuación del ganado al abrir. Complemento del conteo de apertura en existencias.';

alter table public.parametros_sistema
  add column if not exists receptividad_ev_ha numeric(6, 3)
    check (receptividad_ev_ha is null or receptividad_ev_ha > 0);

comment on column public.parametros_sistema.receptividad_ev_ha is
  'Equivalentes vaca por hectárea que el campo sostiene. Convierte una carga de 0,83 EV/ha en "se usa el X% de lo que aguanta", que es la lectura que sirve.';
