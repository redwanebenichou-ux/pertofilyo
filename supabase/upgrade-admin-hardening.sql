-- ============================================
-- UPGRADE: Admin daily-control hardening
-- Run AFTER upgrade-portfolio-v2.sql and upgrade-tracking.sql.
-- Safe to re-run. Existing production database only; fresh installs use setup.sql.
--
-- Owner lockout protection:
--   * If admin_users already has rows, they are preserved.
--   * If it is empty and exactly one Supabase Auth user exists, that user is seeded.
--   * If it is empty and zero/multiple Auth users exist, this script ABORTS
--     before changing policies. Insert your email first, then re-run:
--       insert into public.admin_users(email) values ('YOUR_ADMIN_EMAIL')
--       on conflict do nothing;
-- Also disable public sign-up in Supabase Auth after seeding the owner.
-- ============================================
begin;

create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz default now()
);

do $$
declare
  v_auth_users integer;
  v_email text;
begin
  if not exists (select 1 from public.admin_users) then
    select count(*), min(email) into v_auth_users, v_email from auth.users;
    if v_auth_users = 1 and coalesce(v_email,'') <> '' then
      insert into public.admin_users(email) values (lower(v_email)) on conflict do nothing;
    else
      raise exception 'admin_users is empty and Auth user count is %. Insert your admin email into public.admin_users, then re-run upgrade-admin-hardening.sql.', v_auth_users;
    end if;
  end if;
end $$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Core tables: any authenticated account is no longer automatically admin.
do $$
declare t text;
begin
  foreach t in array array['settings','site_content','projects','services','technologies','experiences','designs','messages'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', 'Admin manage ' || t, t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', 'Admin manage ' || t, t);
  end loop;
end $$;

-- Public contact form: insert only, bounded, cannot spoof read state.
drop policy if exists "Public insert messages" on public.messages;
create policy "Public insert messages" on public.messages
  for insert to anon, authenticated
  with check (
    coalesce(is_read,false) = false
    and length(coalesce(name,'')) between 1 and 200
    and length(coalesce(message,'')) between 1 and 5000
    and length(coalesce(email,'')) <= 320
  );

-- Storage: public URLs still resolve, but anon cannot list the bucket and
-- only the allowlisted admin can write/delete objects.
insert into storage.buckets (id, name, public, file_size_limit)
values ('portfolio', 'portfolio', true, 10485760)
on conflict (id) do update set public = true, file_size_limit = 10485760;

drop policy if exists "Public read portfolio bucket" on storage.objects;
create policy "Public read portfolio bucket" on storage.objects
  for select to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());
drop policy if exists "Admin upload portfolio bucket" on storage.objects;
create policy "Admin upload portfolio bucket" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio' and public.is_admin());
drop policy if exists "Admin update portfolio bucket" on storage.objects;
create policy "Admin update portfolio bucket" on storage.objects
  for update to authenticated
  using (bucket_id = 'portfolio' and public.is_admin())
  with check (bucket_id = 'portfolio' and public.is_admin());
drop policy if exists "Admin delete portfolio bucket" on storage.objects;
create policy "Admin delete portfolio bucket" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());

-- One active portal link per project: revoke older duplicates, then enforce.
update public.portal_tokens tk
set revoked_at = now()
where tk.revoked_at is null
  and exists (
    select 1 from public.portal_tokens newer
    where newer.project_id = tk.project_id
      and newer.revoked_at is null
      and (newer.created_at > tk.created_at or (newer.created_at = tk.created_at and newer.id > tk.id))
  );
create unique index if not exists idx_portal_tokens_one_active
  on public.portal_tokens(project_id) where revoked_at is null;

-- Delivery can only be confirmed once the project is actually delivered/completed.
create or replace function public.confirm_project_delivery(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_project_id uuid;
  v_expires timestamptz;
begin
  if p_token is null or length(p_token) < 20 then return false; end if;
  v_hash := encode(digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');
  select project_id, expires_at into v_project_id, v_expires
    from public.portal_tokens
   where token_hash = v_hash and revoked_at is null;
  if not found then return false; end if;
  if v_expires is not null and v_expires < now() then return false; end if;
  update public.projects
     set delivery_confirmed_at = coalesce(delivery_confirmed_at, now()),
         updated_at = now()
   where id = v_project_id
     and (is_completed = true or status in ('delivered', 'completed'));
  return found;
end;
$$;
revoke all on function public.confirm_project_delivery(text) from public;
grant execute on function public.confirm_project_delivery(text) to anon, authenticated;

-- Tighten anon project columns (remove workflow/private fields).
revoke all on public.projects from anon;
revoke all on public.projects from public;
grant select (
  id, slug, title, category, type, short_description, full_description,
  problem, solution, role, result, features, tech_stack, image_url,
  cover_images, cover_display_mode, logo, gallery, live_url, github_url,
  download_url, video_url, sort_order, featured, published,
  is_completed, project_type, created_at, updated_at,
  case_year, case_platform, case_status, challenge_points, solution_images,
  future_plans, showcase_screens, mockup_style, mockup_settings,
  sections_config, sections_order, sections_visibility, gallery_items,
  custom_links, app_store_url, play_store_url, figma_url, behance_url
) on public.projects to anon;

-- Future tables must not become anon-readable by default.
alter default privileges in schema public revoke select on tables from anon;

notify pgrst, 'reload schema';
commit;
