-- device_photos: Vergleichswerte und kleine Vorschaubilder eigener Gerätefotos.
-- Damit erkennt die App die Geräte im Gym des Nutzers wieder. Das Foto in voller
-- Größe wird nie gespeichert. device_key ist ein Schlüssel aus dem Katalog der App
-- oder custom:<slug> mit dem Namen in device_name.

create table public.device_photos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  device_key  text not null check (device_key ~ '^(custom:)?[a-z0-9_]{1,60}$'),
  device_name text check (device_name is null or (char_length(btrim(device_name)) >= 1 and char_length(device_name) <= 80)),
  -- 384 Werte zu je einem Byte, als Base64
  embedding   text not null check (char_length(embedding) = 512),
  thumb       text not null check (thumb like 'data:image/jpeg;base64,%' and char_length(thumb) <= 60000),
  created_at  timestamptz not null default now(),
  constraint device_photos_custom_needs_name check (device_key not like 'custom:%' or device_name is not null)
);

-- Deckt auch den FK über user_id ab
create index device_photos_user_id_created_at_idx on public.device_photos (user_id, created_at);

-- Supabase vergibt für neue Tabellen keine Rechte mehr von selbst. Ändern braucht die App nicht.
revoke all on public.device_photos from anon, authenticated;
grant select, insert, delete on public.device_photos to authenticated;

alter table public.device_photos enable row level security;

create policy "device_photos_own" on public.device_photos
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
