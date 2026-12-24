-- Tabla principal de puntos de publicidad (copiar y ejecutar en SQL Editor)
create table if not exists public.ad_points (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text default '',
  address text default '',
  type text default 'Vía Pública / Séxtuple',
  provider text default '',
  campaign text default '',
  monthly_cost numeric(12, 2),
  physical_status text default 'ok',
  start_date date,
  end_date date,
  image_url text default '',
  notes text default '',
  lat double precision not null,
  lng double precision not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Migración segura si la tabla ya existía sin los campos de Marketing OOH
alter table public.ad_points add column if not exists campaign text default '';
alter table public.ad_points add column if not exists monthly_cost numeric(12, 2);
alter table public.ad_points add column if not exists physical_status text default 'ok';

-- Habilitar Row Level Security:
-- Lectura pública (para compartir el mapa en modo solo lectura)
-- Escritura restringida a usuarios autenticados (Supabase Auth)
alter table public.ad_points enable row level security;

drop policy if exists "Permitir lectura publica temporal" on public.ad_points;
drop policy if exists "Permitir insercion publica temporal" on public.ad_points;
drop policy if exists "Permitir actualizacion publica temporal" on public.ad_points;
drop policy if exists "Permitir eliminacion publica temporal" on public.ad_points;
drop policy if exists "Lectura publica de puntos" on public.ad_points;
drop policy if exists "Insercion autenticada de puntos" on public.ad_points;
drop policy if exists "Actualizacion autenticada de puntos" on public.ad_points;
drop policy if exists "Eliminacion autenticada de puntos" on public.ad_points;

create policy "Lectura publica de puntos"
  on public.ad_points for select
  using (true);

create policy "Insercion autenticada de puntos"
  on public.ad_points for insert
  to authenticated
  with check (true);

create policy "Actualizacion autenticada de puntos"
  on public.ad_points for update
  to authenticated
  using (true)
  with check (true);

create policy "Eliminacion autenticada de puntos"
  on public.ad_points for delete
  to authenticated
  using (true);

-- Tabla de sucursales / locales Mi Gusto para análisis de cobertura
create table if not exists public.branches (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  address text default '',
  lat double precision not null,
  lng double precision not null,
  created_at timestamptz default now()
);

alter table public.branches enable row level security;

drop policy if exists "Lectura publica de sucursales" on public.branches;
drop policy if exists "Insercion autenticada de sucursales" on public.branches;
drop policy if exists "Eliminacion autenticada de sucursales" on public.branches;

create policy "Lectura publica de sucursales"
  on public.branches for select
  using (true);

create policy "Insercion autenticada de sucursales"
  on public.branches for insert
  to authenticated
  with check (true);

create policy "Eliminacion autenticada de sucursales"
  on public.branches for delete
  to authenticated
  using (true);

-- Bucket de Storage para imágenes de publicidades
insert into storage.buckets (id, name, public)
values ('ad-images', 'ad-images', true)
on conflict (id) do nothing;

drop policy if exists "Lectura publica de imagenes" on storage.objects;
drop policy if exists "Subida publica temporal de imagenes" on storage.objects;
drop policy if exists "Borrado publico temporal de imagenes" on storage.objects;
drop policy if exists "Subida autenticada de imagenes" on storage.objects;
drop policy if exists "Actualizacion autenticada de imagenes" on storage.objects;
drop policy if exists "Borrado autenticado de imagenes" on storage.objects;

create policy "Lectura publica de imagenes"
  on storage.objects for select
  using (bucket_id = 'ad-images');

create policy "Subida autenticada de imagenes"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'ad-images');

create policy "Actualizacion autenticada de imagenes"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'ad-images');

create policy "Borrado autenticado de imagenes"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'ad-images');

-- Tabla de locales de competencia
create table if not exists public.competitors (
  id uuid default gen_random_uuid() primary key,
  brand text not null,
  name text default '',
  address text default '',
  lat double precision not null,
  lng double precision not null,
  created_at timestamptz default now()
);

alter table public.competitors enable row level security;

create policy "Permitir lectura publica competitors"
  on public.competitors for select using (true);

create policy "Permitir insercion autenticada competitors"
  on public.competitors for insert with check (auth.role() = 'authenticated');

create policy "Permitir actualizacion autenticada competitors"
  on public.competitors for update using (auth.role() = 'authenticated');

create policy "Permitir eliminacion autenticada competitors"
  on public.competitors for delete using (auth.role() = 'authenticated');

grant select, insert, update, delete on table public.competitors to anon, authenticated;
