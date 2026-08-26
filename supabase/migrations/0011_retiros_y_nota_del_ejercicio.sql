-- =============================================================================
-- La Media Luna — retiros separados del gasto, y una nota por ejercicio
-- =============================================================================
--
-- Dos cosas que valen mucho más ahora que después de importar cinco años.
--
-- 1. RETIROS ARRIBA Y ABAJO DE LA LÍNEA
--
--    Del campo salen un departamento y un sueldo. No son gastos de producir
--    carne: son distribuciones al dueño. Metidos en la misma bolsa que sanidad
--    y alimentación, la rentabilidad de la operación ganadera da mal y, encima,
--    subestimada —- el campo parece peor productor de lo que es y no se ve que
--    la plata se fue en retiros.
--
--    Es la primera distinción que busca alguien que mira retorno sobre capital:
--    cuánto genera el negocio, y aparte, cuánto se sacó.
--
--    Vive en el rubro y no en cada gasto: "Departamento" es retiro siempre. Un
--    gasto puede desmentir a su rubro con `gastos.naturaleza`, para la excepción
--    puntual, igual que ya pasa con fijo/variable.
--
-- 2. LA NOTA DEL EJERCICIO
--
--    Con cinco años de historia va a haber campañas raras —- las inundaciones
--    que obligaron a vender terneros y vacas antes de tiempo, por ejemplo. Sin
--    contexto, una campaña rara se lee como error de carga o mala gestión.
--
--    Dos líneas escritas por quien estuvo ahí convierten una tabla de números
--    en algo que se puede leer solo desde Europa sin llamar a preguntar.

-- -----------------------------------------------------------------------------
-- 1. Gasto operativo o retiro
-- -----------------------------------------------------------------------------

alter table public.categorias_gasto
  add column naturaleza text not null default 'operativo'
    check (naturaleza in ('operativo', 'retiro'));

comment on column public.categorias_gasto.naturaleza is
  'operativo: cuesta producir carne, va arriba de la línea. retiro: distribución al dueño (departamento, sueldos de familia), va abajo y NO afecta el resultado de la operación.';

alter table public.gastos
  add column naturaleza text
    check (naturaleza is null or naturaleza in ('operativo', 'retiro'));

comment on column public.gastos.naturaleza is
  'Excepción puntual. Nulo = hereda la naturaleza del rubro, que es el caso normal.';

-- -----------------------------------------------------------------------------
-- 2. Los ejercicios, con su nota
-- -----------------------------------------------------------------------------

create table public.ejercicios (
  id          uuid primary key default gen_random_uuid(),
  etiqueta    text not null,
  desde       date not null,
  hasta       date not null,
  cerrado_al  date,
  /**
   * Qué pasó esta campaña, en las palabras del que estuvo. Texto libre y corto
   * a propósito: si fuera un formulario con campos, nadie lo llena.
   */
  nota        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  synced_at   timestamptz,
  deleted_at  timestamptz,
  check (hasta > desde)
);

comment on table public.ejercicios is
  'El período del negocio (julio a junio) con la nota que explica la campaña. Sin la nota, un año raro se lee como error de carga.';

create unique index ejercicios_etiqueta_idx
  on public.ejercicios (etiqueta)
  where deleted_at is null;

create trigger ejercicios_lww
  before update on public.ejercicios
  for each row execute function public.lww_guard();

alter table public.ejercicios enable row level security;

create policy ejercicios_select on public.ejercicios
  for select to authenticated
  using (public.es_administrador() or public.es_inversor());

create policy ejercicios_insert on public.ejercicios
  for insert to authenticated
  with check (public.es_administrador());

create policy ejercicios_update on public.ejercicios
  for update to authenticated
  using (public.es_administrador() or public.es_inversor())
  with check (public.es_administrador());

-- Los cinco ejercicios que hoy tienen datos. Sin notas: las escribe quien
-- estuvo, no la migración.
insert into public.ejercicios (etiqueta, desde, hasta, cerrado_al)
values
  ('2021/22', '2021-07-01', '2022-06-30', '2022-06-30'),
  ('2022/23', '2022-07-01', '2023-06-30', '2023-06-30'),
  ('2023/24', '2023-07-01', '2024-06-30', '2024-06-30'),
  ('2024/25', '2024-07-01', '2025-06-30', '2025-06-30'),
  ('2025/26', '2025-07-01', '2026-06-30', '2026-06-30');
