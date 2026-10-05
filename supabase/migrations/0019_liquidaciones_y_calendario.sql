-- =============================================================================
-- Liquidaciones, vencimientos y calendario del campo
-- =============================================================================
--
-- Hasta acá una venta era una fila suelta con un número de comprobante al
-- costado. Eso alcanzaba para buscarla, no para verificarla: el desglose de la
-- consignataria (comisión, compensación, recepción, derecho municipal,
-- retenciones), las cuotas y a nombre de quién salió vivían solo en el papel.
--
-- `liquidaciones` es el papel entero, cargado una vez. Las ventas del sistema
-- apuntan a él: una liquidación puede tener varias categorías (varias filas de
-- venta) y una venta sin papel sigue siendo válida, solo que no verificable.
--
-- Dos cosas quedan explícitas porque la planilla las escondía:
--
--   - `titular`: a nombre de quién salió. Hay dos campos administrados por la
--     misma persona (La Medialuna/Don Pancho y El Manantial) y ventas que salen
--     a nombre de uno con hacienda del otro. Sin esto la información se cruza.
--   - `planilla`: lo que decía la planilla de Excel para esa misma operación.
--     No se usa para calcular nada; existe para poder mostrar lado a lado qué
--     dijo el campo y qué dice el comprobante, y que la diferencia no dependa
--     de la memoria de nadie.

create table if not exists public.liquidaciones (
  id                  uuid primary key default gen_random_uuid(),
  numero              text not null,
  consignataria       text,
  consignataria_cuit  text,
  titular             text not null default 'LA MEDIALUNA DE TOSTADO S.A.',
  titular_cuit        text,
  renspa              text,
  remate              text,
  fecha_operacion     date not null,
  fecha_liquidacion   date,
  cabezas             integer check (cabezas is null or cabezas >= 0),
  kilos               numeric(14, 2) check (kilos is null or kilos >= 0),
  bruto               numeric(16, 2) not null check (bruto >= 0),
  -- [{concepto, alicuota, importe, grupo}] con grupo en
  -- 'gasto' (descuenta y lleva IVA), 'no_gravado' (descuenta, sin IVA),
  -- 'retencion' (impuesto retenido). Importes en negativo, como en el papel.
  conceptos           jsonb not null default '[]'::jsonb,
  iva                 numeric(16, 2),
  total               numeric(16, 2),
  moneda_original     text not null default 'ARS' check (moneda_original in ('ARS', 'USD')),
  archivo             text,
  planilla            jsonb,
  -- Lo que hay que preguntarle al campo sobre este papel. Null = nada pendiente.
  pregunta            text,
  nota                text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  synced_at           timestamptz,
  deleted_at          timestamptz
);

comment on table public.liquidaciones is
  'El comprobante de la consignataria entero: desglose, cuotas, titular y lo que decía la planilla. Las ventas apuntan acá.';
comment on column public.liquidaciones.titular is
  'A nombre de quién salió la liquidación. Si no es la sociedad, la hacienda puede ser de otro campo.';
comment on column public.liquidaciones.planilla is
  'Lo que anotó la planilla para esta operación. Solo para comparar, nunca para calcular.';

create unique index if not exists liquidaciones_numero_idx
  on public.liquidaciones (numero) where deleted_at is null;

create table if not exists public.vencimientos (
  id              uuid primary key default gen_random_uuid(),
  liquidacion_id  uuid not null references public.liquidaciones (id),
  fecha           date not null,
  importe         numeric(16, 2) not null check (importe > 0),
  cobrado_el      date,
  nota            text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  synced_at       timestamptz,
  deleted_at      timestamptz
);

comment on table public.vencimientos is
  'Cada cuota que trae la liquidación. cobrado_el vacío = todavía no se confirmó el cobro.';

create index if not exists vencimientos_fecha_idx
  on public.vencimientos (fecha) where deleted_at is null;

alter table public.ventas
  add column if not exists liquidacion_id uuid references public.liquidaciones (id),
  add column if not exists nota text;

-- Destete y tacto con datos a medias. Al principio lo normal va a ser saber que
-- hubo un destete y no saber cuántos terneros: se registra igual, marcado, en
-- vez de no registrarlo.
alter table public.destete
  alter column cantidad_terneros drop not null,
  add column if not exists estado text not null default 'confirmado'
    check (estado in ('confirmado', 'estimado', 'pedir_dato')),
  add column if not exists nota text;

alter table public.prenez
  alter column cantidad_diagnosticada drop not null,
  alter column cantidad_prenada drop not null,
  add column if not exists estado text not null default 'confirmado'
    check (estado in ('confirmado', 'estimado', 'pedir_dato')),
  add column if not exists nota text;

-- -----------------------------------------------------------------------------
-- Calendario
-- -----------------------------------------------------------------------------
--
-- Lo que pasó en el campo y cuándo, aunque todavía no se sepa el detalle. Las
-- ventas, cuotas, tactos y destetes ya tienen su tabla y el calendario los lee
-- de ahí; esta tabla guarda lo demás (vacunaciones, servicio, pagos, lo que
-- sea) y, sobre todo, los huecos: "destete 2024 — pedirle el dato a Nicolás".

create table if not exists public.eventos_campo (
  id          uuid primary key default gen_random_uuid(),
  fecha       date not null,
  tipo        text not null check (tipo in (
                'destete', 'tacto', 'servicio', 'sanidad', 'venta', 'cobro',
                'pago', 'compra', 'conteo', 'otro')),
  titulo      text not null,
  detalle     text,
  estado      text not null default 'registrado'
              check (estado in ('registrado', 'pedir_dato', 'estimado')),
  -- La pregunta concreta para el encargado, y lo que contestó.
  pregunta    text,
  respuesta   text,
  campo       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  synced_at   timestamptz,
  deleted_at  timestamptz
);

comment on table public.eventos_campo is
  'Eventos del campo que no son ventas ni cuotas, y los huecos de información con la pregunta para el encargado.';

create index if not exists eventos_campo_fecha_idx
  on public.eventos_campo (fecha) where deleted_at is null;

create trigger liquidaciones_lww before update on public.liquidaciones
  for each row execute function public.lww_guard();
create trigger vencimientos_lww before update on public.vencimientos
  for each row execute function public.lww_guard();
create trigger eventos_campo_lww before update on public.eventos_campo
  for each row execute function public.lww_guard();

alter table public.liquidaciones enable row level security;
alter table public.vencimientos enable row level security;
alter table public.eventos_campo enable row level security;

create policy liquidaciones_select on public.liquidaciones for select to authenticated
  using (public.es_administrador() or public.es_inversor());
create policy liquidaciones_insert on public.liquidaciones for insert to authenticated
  with check (public.es_administrador());
create policy liquidaciones_update on public.liquidaciones for update to authenticated
  using (public.es_administrador() or public.es_inversor()) with check (public.es_administrador());

create policy vencimientos_select on public.vencimientos for select to authenticated
  using (public.es_administrador() or public.es_inversor());
create policy vencimientos_insert on public.vencimientos for insert to authenticated
  with check (public.es_administrador());
create policy vencimientos_update on public.vencimientos for update to authenticated
  using (public.es_administrador() or public.es_inversor()) with check (public.es_administrador());

create policy eventos_campo_select on public.eventos_campo for select to authenticated
  using (public.es_administrador() or public.es_inversor());
create policy eventos_campo_insert on public.eventos_campo for insert to authenticated
  with check (public.es_administrador());
create policy eventos_campo_update on public.eventos_campo for update to authenticated
  using (public.es_administrador() or public.es_inversor()) with check (public.es_administrador());

-- -----------------------------------------------------------------------------
-- Archivos de los comprobantes
-- -----------------------------------------------------------------------------
--
-- Privado: son papeles con CUIT, montos y compradores. Se leen con una URL
-- firmada de vida corta, nunca con un link público.

insert into storage.buckets (id, name, public)
values ('comprobantes', 'comprobantes', false)
on conflict (id) do nothing;

create policy comprobantes_select on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes' and (public.es_administrador() or public.es_inversor()));
create policy comprobantes_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'comprobantes' and public.es_administrador());
