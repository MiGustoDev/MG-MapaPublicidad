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

-- Habilitar Row Level Security (ajustar políticas según si usan Auth o no)
alter table public.ad_points enable row level security;

create policy "Permitir lectura publica temporal"
  on public.ad_points for select using (true);

create policy "Permitir insercion publica temporal"
  on public.ad_points for insert with check (true);

create policy "Permitir actualizacion publica temporal"
  on public.ad_points for update using (true);

create policy "Permitir eliminacion publica temporal"
  on public.ad_points for delete using (true);

-- Bucket de Storage para imágenes de publicidades
insert into storage.buckets (id, name, public)
values ('ad-images', 'ad-images', true)
on conflict (id) do nothing;

create policy "Lectura publica de imagenes"
  on storage.objects for select using (bucket_id = 'ad-images');

create policy "Subida publica temporal de imagenes"
  on storage.objects for insert with check (bucket_id = 'ad-images');

create policy "Borrado publico temporal de imagenes"
  on storage.objects for delete using (bucket_id = 'ad-images');
