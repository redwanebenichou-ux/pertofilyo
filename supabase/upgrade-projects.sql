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

-- SUPERSEDED GUARD: never re-run after tracking/setup hardening; it would
-- regress get_client_project and storage policies.
do $$
begin
  if to_regclass('public.project_messages') is not null or to_regclass('public.portal_tokens') is not null then
    raise exception 'upgrade-projects.sql is superseded: tracking already exists. Run upgrade-portfolio-v2.sql, upgrade-tracking.sql, then upgrade-admin-hardening.sql instead.';
  end if;
end $$;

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

-- Refresh the public tracking RPC so clients also receive the project logo.
create or replace function public.get_client_project(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_project_id uuid;
  v_expires timestamptz;
  v_result jsonb;
begin
  if p_token is null or length(p_token) < 20 then
    return null;
  end if;

  v_hash := encode(digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');

  select project_id, expires_at
    into v_project_id, v_expires
    from public.portal_tokens
   where token_hash = v_hash
     and revoked_at is null;

  if not found then
    return null;
  end if;

  if v_expires is not null and v_expires < now() then
    return null;
  end if;

  update public.portal_tokens
     set last_accessed_at = now()
   where token_hash = v_hash;

  select jsonb_build_object(
    'id', p.id,
    'slug', p.slug,
    'title', p.title,
    'category', p.category,
    'type', p.type,
    'short_description', p.short_description,
    'full_description', p.full_description,
    'tech_stack', p.tech_stack,
    'image_url', p.image_url,
    'logo', p.logo,
    'gallery', p.gallery,
    'live_url', p.live_url,
    'download_url', p.download_url,
    'video_url', p.video_url,
    'preview_url', p.preview_url,
    'status', p.status,
    'progress_percent', coalesce(p.progress_percent, 0),
    'milestones', coalesce(p.milestones, '[]'::jsonb),
    'start_date', p.start_date,
    'deadline', p.deadline,
    'client_name', p.client_name,
    'company', p.company,
    'currency', p.currency,
    'invoices', coalesce((
      select jsonb_agg(inv order by inv ->> 'issued_at')
      from (
        select jsonb_build_object(
          'id', i.id,
          'number', i.number,
          'items', i.items,
          'amount', i.amount,
          'tax_percent', i.tax_percent,
          'total_amount', i.total_amount,
          'currency', i.currency,
          'status', i.status,
          'issued_at', i.issued_at,
          'due_at', i.due_at,
          'paid_amount', coalesce((select sum(pay.amount) from public.payments pay where pay.invoice_id = i.id), 0),
          'remaining', greatest(i.total_amount - coalesce((select sum(pay.amount) from public.payments pay where pay.invoice_id = i.id), 0), 0)
        ) as inv
        from public.invoices i
        where i.project_id = p.id
      ) s
    ), '[]'::jsonb)
  ) into v_result
  from public.projects p
  where p.id = v_project_id;

  return v_result;
end;
$$;

revoke all on function public.get_client_project(text) from public;
grant execute on function public.get_client_project(text) to anon, authenticated;
