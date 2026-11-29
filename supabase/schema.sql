-- OUR LITTLE UNIVERSE — Supabase schema
-- Run this entire file in Supabase Dashboard > SQL Editor.
-- Public visitors can read albums/photos. Only rows in admin_members can write.

create extension if not exists pgcrypto;

create table if not exists public.admin_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  added_at timestamptz not null default now()
);

create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  cover_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.albums(id) on delete cascade,
  storage_path text not null unique,
  caption text not null default '',
  taken_at date,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.albums (title, slug, description, sort_order)
values
 ('Random Moments', 'random-moments', 'The unexpected, the unforgettable.', 1),
 ('Us at Graduation', 'us-at-graduation', 'Caps in the air, memories everywhere.', 2),
 ('Little Adventures', 'little-adventures', 'Somewhere together is always the best place.', 3),
 ('Late Night Talks', 'late-night-talks', 'One more story before we call it a night.', 4),
 ('The Celebrations', 'the-celebrations', 'Every reason to laugh, every reason to stay.', 5)
on conflict (slug) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
 ('memories', 'memories', true, 15728640, array['image/jpeg','image/png','image/webp','image/gif','image/avif']),
 ('soundtrack', 'soundtrack', true, 52428800, array['audio/mpeg','audio/mp3','audio/wav','audio/ogg','audio/mp4','audio/aac'])
on conflict (id) do update set public = excluded.public;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_members
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admin_members enable row level security;
alter table public.albums enable row level security;
alter table public.photos enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "Admins can read admin list" on public.admin_members;
create policy "Admins can read admin list" on public.admin_members
for select to authenticated using (public.is_admin());

drop policy if exists "Public can read albums" on public.albums;
create policy "Public can read albums" on public.albums
for select to anon, authenticated using (true);

drop policy if exists "Admins manage albums" on public.albums;
create policy "Admins manage albums" on public.albums
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public can read photos" on public.photos;
create policy "Public can read photos" on public.photos
for select to anon, authenticated using (true);

drop policy if exists "Admins manage photos" on public.photos;
create policy "Admins manage photos" on public.photos
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public can read settings" on public.site_settings;
create policy "Public can read settings" on public.site_settings
for select to anon, authenticated using (true);

drop policy if exists "Admins manage settings" on public.site_settings;
create policy "Admins manage settings" on public.site_settings
for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Public visitors can view images and soundtrack because these buckets are public.
-- Only approved admins can upload, replace, or delete files.
drop policy if exists "Public view memory files" on storage.objects;
create policy "Public view memory files" on storage.objects
for select to anon, authenticated using (bucket_id in ('memories','soundtrack'));

drop policy if exists "Admins upload memory files" on storage.objects;
create policy "Admins upload memory files" on storage.objects
for insert to authenticated with check (
  bucket_id in ('memories','soundtrack') and public.is_admin()
);

drop policy if exists "Admins update memory files" on storage.objects;
create policy "Admins update memory files" on storage.objects
for update to authenticated using (
  bucket_id in ('memories','soundtrack') and public.is_admin()
) with check (
  bucket_id in ('memories','soundtrack') and public.is_admin()
);

drop policy if exists "Admins delete memory files" on storage.objects;
create policy "Admins delete memory files" on storage.objects
for delete to authenticated using (
  bucket_id in ('memories','soundtrack') and public.is_admin()
);

-- Optional: add the first administrator after they sign up:
-- insert into public.admin_members (user_id, display_name)
-- select id, 'Founder' from auth.users where email = 'YOUR_EMAIL_ADDRESS'
-- on conflict (user_id) do nothing;
