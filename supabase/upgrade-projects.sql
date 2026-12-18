-- ============================================
-- UPGRADE: Project lifecycle (in-progress vs completed)
-- Run ONCE in Supabase SQL Editor (safe to re-run).
-- ============================================
-- What it does:
--  1) Adds is_completed to projects (default false).
--  2) Marks every currently-published project as completed so nothing
--     disappears from the public site after the stricter policy.
--  3) Tightens the public read policy: visitors see ONLY projects that are
--     published AND completed. In-progress projects stay admin-only and are
--     shared with the client through the secret tracking link.
-- ============================================

alter table public.projects add column if not exists is_completed boolean not null default false;

update public.projects set is_completed = true where published = true and is_completed = false;

drop policy if exists "Public read published projects" on public.projects;
create policy "Public read published projects" on public.projects
  for select to anon, authenticated
  using (published = true and is_completed = true);

-- Make sure the storage bucket for device uploads exists (used by the admin
-- "upload from device" feature). Safe to re-run.
insert into storage.buckets (id, name, public)
values ('portfolio', 'portfolio', true)
on conflict (id) do nothing;

drop policy if exists "Public read portfolio bucket" on storage.objects;
create policy "Public read portfolio bucket" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'portfolio');

drop policy if exists "Admin upload portfolio bucket" on storage.objects;
create policy "Admin upload portfolio bucket" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio');

drop policy if exists "Admin update portfolio bucket" on storage.objects;
create policy "Admin update portfolio bucket" on storage.objects
  for update to authenticated
  using (bucket_id = 'portfolio');

drop policy if exists "Admin delete portfolio bucket" on storage.objects;
create policy "Admin delete portfolio bucket" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio');

notify pgrst, 'reload schema';
