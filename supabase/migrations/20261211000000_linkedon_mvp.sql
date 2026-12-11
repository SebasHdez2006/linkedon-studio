create extension if not exists pgcrypto;

create table if not exists public.creations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Sin título',
  brief text not null,
  format text not null check (format in ('visual', 'video')),
  status text not null default 'uploaded' check (status in ('uploaded', 'generating', 'ready', 'error')),
  source_path text,
  source_filename text,
  source_mime_type text,
  generated_path text,
  result_json jsonb,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.creations enable row level security;

drop policy if exists "Users can view their own creations" on public.creations;
create policy "Users can view their own creations"
  on public.creations for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own creations" on public.creations;
create policy "Users can create their own creations"
  on public.creations for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own creations" on public.creations;
create policy "Users can update their own creations"
  on public.creations for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit)
values ('source-media', 'source-media', false, 524288000), ('generated-content', 'generated-content', false, 524288000)
on conflict (id) do update set file_size_limit = excluded.file_size_limit;

drop policy if exists "Users can upload source media to their folder" on storage.objects;
create policy "Users can upload source media to their folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'source-media' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists "Users can read their source media" on storage.objects;
create policy "Users can read their source media"
  on storage.objects for select to authenticated
  using (bucket_id = 'source-media' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists "Users can upload generated content to their folder" on storage.objects;
create policy "Users can upload generated content to their folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'generated-content' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists "Users can update generated content in their folder" on storage.objects;
create policy "Users can update generated content in their folder"
  on storage.objects for update to authenticated
  using (bucket_id = 'generated-content' and (storage.foldername(name))[1] = (select auth.uid()::text))
  with check (bucket_id = 'generated-content' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists "Users can read generated content" on storage.objects;
create policy "Users can read generated content"
  on storage.objects for select to authenticated
  using (bucket_id = 'generated-content' and (storage.foldername(name))[1] = (select auth.uid()::text));
