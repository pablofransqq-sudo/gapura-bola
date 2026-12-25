create extension if not exists pgcrypto;

create table if not exists public.galleries (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 1 and 80),
  visibility text not null default 'unlisted'
    check (visibility in ('public', 'unlisted', 'private')),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.images (
  id uuid primary key default gen_random_uuid(),
  gallery_id uuid not null references public.galleries(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  size bigint not null check (size > 0 and size <= 20971520),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists images_gallery_id_idx on public.images(gallery_id);
create index if not exists images_owner_created_idx on public.images(owner_id, created_at desc);

alter table public.galleries enable row level security;
alter table public.images enable row level security;

create policy "Gallery owner can manage galleries"
  on public.galleries for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "Anyone can view public galleries"
  on public.galleries for select to anon, authenticated
  using (visibility in ('public', 'unlisted'));

create policy "Image owner can manage images"
  on public.images for all to authenticated
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.galleries g
      where g.id = gallery_id and g.owner_id = auth.uid()
    )
  );

create policy "Anyone can view images in shareable galleries"
  on public.images for select to anon, authenticated
  using (
    exists (
      select 1 from public.galleries g
      where g.id = gallery_id and g.visibility in ('public', 'unlisted')
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('treasure-images', 'treasure-images', false, 20971520, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

create policy "Users upload into their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'treasure-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users read their own stored images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'treasure-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete their own stored images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'treasure-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
