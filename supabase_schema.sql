-- Tabla lista para Supabase (copiar y ejecutar en SQL Editor)
create table if not exists public.ad_points (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text default '',
  address text default '',
  type text default 'Vía Pública / Séxtuple',
  provider text default '',
  start_date date,
  end_date date,
  image_url text default '',
  notes text default '',
  lat double precision not null,
  lng double precision not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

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
