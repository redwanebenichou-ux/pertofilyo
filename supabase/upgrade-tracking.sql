-- ============================================
-- UPGRADE: Client Tracking Portal (9 sections) + Invoice simplification
-- Run ONCE in Supabase SQL Editor (safe to re-run).
-- ============================================
-- Adds:
--   1) Progress-unlocked client portal fields on public.projects.
--   2) project_updates (activity log), project_files (documents),
--      project_messages (secure two-way communication) — admin-only RLS.
--   3) Strict column-level anon privileges on public.projects so client
--      and financial/private fields can NEVER leak from the public API.
--   4) Updated get_client_project(token) RPC returning only safe fields
--      for the 9 tracking sections, plus post_client_message() and
--      confirm_project_delivery() RPCs gated by the secret token hash.
-- Tax is no longer exposed anywhere (invoices.tax_percent kept only for
-- backwards compatibility and always treated as 0 by the UI).
-- ============================================

create extension if not exists "pgcrypto";

-- ---------- 1) Projects: client tracking fields ----------
alter table public.projects add column if not exists timeline jsonb default '[
  {"title":"تحليل المتطلبات","status":"pending","date":null},
  {"title":"دراسة وتصميم UI/UX","status":"pending","date":null},
  {"title":"تطوير الواجهات","status":"pending","date":null},
  {"title":"تطوير Backend","status":"pending","date":null},
  {"title":"ربط قاعدة البيانات","status":"pending","date":null},
  {"title":"الاختبارات","status":"pending","date":null},
  {"title":"النشر والتسليم","status":"pending","date":null}
]'::jsonb;

alter table public.projects add column if not exists client_media_unlock_at integer not null default 40 check (client_media_unlock_at between 0 and 100);
alter table public.projects add column if not exists client_preview_unlock_at integer not null default 60 check (client_preview_unlock_at between 0 and 100);
alter table public.projects add column if not exists preview_version text default '';
alter table public.projects add column if not exists delivery_url text default '';
alter table public.projects add column if not exists delivery_notes text default '';
alter table public.projects add column if not exists delivery_confirmed_at timestamptz;

-- ---------- 2) New tables ----------
create table if not exists public.project_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null default '',
  body text not null default '',
  image_url text default '',
  update_date date not null default current_date,
  unlock_at_progress integer not null default 0 check (unlock_at_progress between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  label text not null default '',
  category text not null default 'doc' check (category in ('requirements','designs','mockups','pdf','screens','doc','final')),
  file_url text not null default '',
  unlock_at_progress integer not null default 0 check (unlock_at_progress between 0 and 100),
  delivery_only boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_role text not null check (author_role in ('client','admin')),
  kind text not null default 'message' check (kind in ('message','feedback','change_request','bug_report','design_approval','reply')),
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_project_updates_project on public.project_updates(project_id, update_date desc);
create index if not exists idx_project_files_project on public.project_files(project_id, created_at desc);
create index if not exists idx_project_messages_project on public.project_messages(project_id, created_at);

-- ---------- 3) RLS & least-privilege grants ----------
alter table public.project_updates enable row level security;
alter table public.project_files enable row level security;
alter table public.project_messages enable row level security;

drop policy if exists "Admin manage project_updates" on public.project_updates;
create policy "Admin manage project_updates" on public.project_updates
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage project_files" on public.project_files;
create policy "Admin manage project_files" on public.project_files
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage project_messages" on public.project_messages;
create policy "Admin manage project_messages" on public.project_messages
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.project_updates, public.project_files, public.project_messages from anon;
revoke all on public.project_updates, public.project_files, public.project_messages from public;
grant select, insert, update, delete on public.project_updates, public.project_files, public.project_messages to authenticated;

-- Keep the public read policy strict (published AND completed only).
drop policy if exists "Public read published projects" on public.projects;
create policy "Public read published projects" on public.projects
  for select to anon, authenticated
  using (published = true and is_completed = true);

-- Column-level anon allowlist: client, financial and private tracking
-- columns are unreachable from the public API even with a direct REST call.
revoke all on public.projects from anon;
revoke all on public.projects from public;
grant select, insert, update, delete on public.projects to authenticated;
grant select (
  id, slug, title, category, type, short_description, full_description,
  problem, solution, role, result, features, tech_stack, image_url,
  cover_images, cover_display_mode, logo, gallery, live_url, github_url,
  download_url, video_url, preview_url, sort_order, featured, published,
  is_completed, project_type, currency, status, progress_percent,
  start_date, deadline, created_at, updated_at,
  case_year, case_platform, case_status, challenge_points, solution_images,
  future_plans, showcase_screens, mockup_style, mockup_settings,
  sections_config, sections_order, sections_visibility, gallery_items,
  custom_links, app_store_url, play_store_url, figma_url, behance_url
) on public.projects to anon;

-- ---------- 4) Secure client tracking RPC (9 sections) ----------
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
  v_progress integer;
  v_media_unlocked boolean;
  v_preview_unlocked boolean;
  v_delivery_ready boolean;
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

  select coalesce(p.progress_percent, 0),
         coalesce(p.progress_percent, 0) >= coalesce(p.client_media_unlock_at, 40),
         coalesce(p.progress_percent, 0) >= coalesce(p.client_preview_unlock_at, 60),
         (p.is_completed = true or p.status in ('delivered', 'completed'))
    into v_progress, v_media_unlocked, v_preview_unlocked, v_delivery_ready
    from public.projects p
   where p.id = v_project_id;

  if not found then
    return null;
  end if;

  select jsonb_build_object(
    'id', p.id,
    'slug', p.slug,
    'title', p.title,
    'category', p.category,
    'type', p.type,
    'logo', coalesce(p.logo, ''),
    'status', p.status,
    'progress_percent', coalesce(p.progress_percent, 0),
    'start_date', p.start_date,
    'deadline', p.deadline,
    'last_update_at', coalesce(
      (select max(u.update_date::timestamptz) from public.project_updates u where u.project_id = p.id),
      p.updated_at
    ),
    'tech_stack', coalesce(p.tech_stack, '[]'::jsonb),
    'timeline', coalesce(p.timeline, '[]'::jsonb),
    'milestones', coalesce(p.milestones, '[]'::jsonb),
    'currency', coalesce(p.currency, 'DZD'),

    -- Progress-gated images: initially the client sees only name + logo.
    'image_url', case when v_media_unlocked then coalesce(p.image_url, '') else '' end,
    'cover_images', case when v_media_unlocked then coalesce(p.cover_images, '[]'::jsonb) else '[]'::jsonb end,
    'gallery', case when v_media_unlocked then coalesce(p.gallery, '[]'::jsonb) else '[]'::jsonb end,
    'preview_url', case when v_preview_unlocked then coalesce(p.preview_url, '') else '' end,
    'preview_version', case when v_preview_unlocked then coalesce(p.preview_version, '') else '' end,
    'video_url', case when v_preview_unlocked then coalesce(p.video_url, '') else '' end,
    'preview_images', case when v_preview_unlocked then coalesce((
      select jsonb_agg(jsonb_build_object('label', f.label, 'url', f.file_url) order by f.created_at)
      from public.project_files f
      where f.project_id = p.id and f.category = 'screens' and f.unlock_at_progress <= v_progress
    ), '[]'::jsonb) else '[]'::jsonb end,

    -- Activity log
    'updates', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', u.id, 'title', u.title, 'body', u.body,
        'image_url', coalesce(u.image_url, ''), 'update_date', u.update_date
      ) order by u.update_date desc, u.created_at desc)
      from public.project_updates u
      where u.project_id = p.id and u.unlock_at_progress <= v_progress
    ), '[]'::jsonb),

    -- Files & documents
    'files', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'label', f.label, 'category', f.category,
        'file_url', f.file_url, 'created_at', f.created_at
      ) order by f.created_at desc)
      from public.project_files f
      where f.project_id = p.id
        and f.unlock_at_progress <= v_progress
        and (f.delivery_only = false or v_delivery_ready)
    ), '[]'::jsonb),

    -- Two-way communication
    'messages', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'author_role', m.author_role, 'kind', m.kind,
        'body', m.body, 'created_at', m.created_at
      ) order by m.created_at)
      from public.project_messages m
      where m.project_id = p.id
    ), '[]'::jsonb),

    -- Payments & invoices (no tax)
    'financials', jsonb_build_object(
      'project_cost', coalesce((
        select sum(i.total_amount) from public.invoices i where i.project_id = p.id
      ), 0),
      'paid_total',
        coalesce((select sum(pay.amount) from public.payments pay
                   where pay.project_id = p.id
                      or pay.invoice_id in (select i.id from public.invoices i where i.project_id = p.id)), 0),
      'payments', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', pay.id, 'invoice_id', pay.invoice_id, 'amount', pay.amount,
          'currency', coalesce(pay.currency, p.currency, 'DZD'),
          'paid_at', pay.paid_at, 'method', pay.method, 'reference', coalesce(pay.reference, ''),
          'status', 'paid'
        ) order by pay.paid_at, pay.created_at)
        from public.payments pay
        where pay.project_id = p.id
           or pay.invoice_id in (select i.id from public.invoices i where i.project_id = p.id)
      ), '[]'::jsonb),
      'invoices', coalesce((
        select jsonb_agg(inv order by inv ->> 'issued_at')
        from (
          select jsonb_build_object(
            'id', i.id,
            'number', i.number,
            'client_name', i.client_name,
            'items', i.items,
            'amount', i.amount,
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
    ),

    -- Project delivery
    'delivery', jsonb_build_object(
      'ready', v_delivery_ready,
      'delivery_url', case when v_delivery_ready then coalesce(nullif(p.delivery_url, ''), nullif(p.live_url, ''), '') else '' end,
      'delivery_notes', case when v_delivery_ready then coalesce(p.delivery_notes, '') else '' end,
      'delivery_date', case when v_delivery_ready then coalesce(p.deadline, p.updated_at::date) else null end,
      'confirmed_at', p.delivery_confirmed_at,
      'files', case when v_delivery_ready then coalesce((
        select jsonb_agg(jsonb_build_object('label', f.label, 'file_url', f.file_url) order by f.created_at)
        from public.project_files f
        where f.project_id = p.id and f.category = 'final'
      ), '[]'::jsonb) else '[]'::jsonb end
    ),

    'live_url', case when v_delivery_ready then coalesce(p.live_url, '') else '' end,
    'download_url', case when v_delivery_ready then coalesce(p.download_url, '') else '' end
  ) into v_result
  from public.projects p
  where p.id = v_project_id;

  return v_result;
end;
$$;

-- ---------- 5) Client message RPC (token-gated) ----------
create or replace function public.post_client_message(p_token text, p_kind text, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_project_id uuid;
  v_expires timestamptz;
  v_kind text;
  v_body text;
  v_row public.project_messages;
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

  v_kind := lower(trim(coalesce(p_kind, 'message')));
  if v_kind not in ('message', 'feedback', 'change_request', 'bug_report', 'design_approval') then
    v_kind := 'message';
  end if;

  v_body := left(trim(coalesce(p_body, '')), 3000);
  if length(v_body) < 1 then
    return null;
  end if;

  insert into public.project_messages (project_id, author_role, kind, body)
  values (v_project_id, 'client', v_kind, v_body)
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id, 'author_role', v_row.author_role, 'kind', v_row.kind,
    'body', v_row.body, 'created_at', v_row.created_at
  );
end;
$$;

-- ---------- 6) Client delivery confirmation RPC (token-gated) ----------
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
  if p_token is null or length(p_token) < 20 then
    return false;
  end if;

  v_hash := encode(digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');
  select project_id, expires_at
    into v_project_id, v_expires
    from public.portal_tokens
   where token_hash = v_hash
     and revoked_at is null;

  if not found then
    return false;
  end if;
  if v_expires is not null and v_expires < now() then
    return false;
  end if;

  update public.projects
     set delivery_confirmed_at = coalesce(delivery_confirmed_at, now()),
         updated_at = now()
   where id = v_project_id;

  return found;
end;
$$;

revoke all on function public.get_client_project(text) from public;
grant execute on function public.get_client_project(text) to anon, authenticated;

revoke all on function public.post_client_message(text, text, text) from public;
grant execute on function public.post_client_message(text, text, text) to anon, authenticated;

revoke all on function public.confirm_project_delivery(text) from public;
grant execute on function public.confirm_project_delivery(text) to anon, authenticated;

notify pgrst, 'reload schema';
