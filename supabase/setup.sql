-- ============================================
-- Red1 Studio Portfolio - Supabase Setup
-- ============================================
-- HOW TO USE:
-- 1) Open your Supabase project dashboard
-- 2) Go to SQL Editor -> New query
-- 3) Paste this entire file and click RUN
-- 4) Go to Authentication -> Users -> Add user (email/password)
--    This will be YOUR admin account.
-- 5) Go to Storage and confirm the "portfolio" bucket exists (this script creates it).
-- 6) Copy your Project URL and anon/public key into js/config.js
-- ============================================

-- ---------- Extensions ----------
create extension if not exists "pgcrypto";

-- ---------- Helper: updated_at trigger ----------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ---------- SETTINGS (single row) ----------
create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  owner_name text default 'Redouane Benichou',
  studio_name text default 'Red1 Studio',
  tagline jsonb default '{"en":"Software Developer & Founder of Red1 Studio","fr":"DÃ©veloppeur logiciel & Fondateur de Red1 Studio","ar":"Ù…Ø·ÙˆØ± Ø¨Ø±Ù…Ø¬ÙŠØ§Øª ÙˆÙ…Ø¤Ø³Ø³ Red1 Studio"}'::jsonb,
  email text default 'contact@red1studio.com',
  whatsapp text default '',
  github text default '',
  linkedin text default '',
  facebook text default '',
  x_url text default '',
  logo_url text default 'assets/images/logo.png',
  profile_image_url text default '',
  cv_url text default '',
  accent_color text default '#D1001F',
  default_theme text default 'dark',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

insert into public.settings (id) values (1) on conflict (id) do nothing;

drop trigger if exists trg_settings_updated_at on public.settings;
create trigger trg_settings_updated_at before update on public.settings
for each row execute function public.set_updated_at();

-- ---------- SITE CONTENT (keyed blocks like about, hero, studio) ----------
create table if not exists public.site_content (
  key text primary key,
  title jsonb default '{}'::jsonb,
  subtitle jsonb default '{}'::jsonb,
  body jsonb default '{}'::jsonb,
  data jsonb default '{}'::jsonb,
  updated_at timestamptz default now()
);

drop trigger if exists trg_site_content_updated_at on public.site_content;
create trigger trg_site_content_updated_at before update on public.site_content
for each row execute function public.set_updated_at();

-- ---------- PROJECTS ----------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title jsonb default '{}'::jsonb,
  category text default 'web',
  type text default 'web',                    -- web | mobile (device mockup)
  short_description jsonb default '{}'::jsonb,
  full_description jsonb default '{}'::jsonb,
  problem jsonb default '{}'::jsonb,
  solution jsonb default '{}'::jsonb,
  role jsonb default '{}'::jsonb,
  features jsonb default '[]'::jsonb,        -- array of strings
  tech_stack jsonb default '[]'::jsonb,      -- array of strings
  image_url text default '',
  gallery jsonb default '[]'::jsonb,          -- array of image URLs
  live_url text default '',
  github_url text default '',
  download_url text default '',
  video_url text default '',
  result jsonb default '{}'::jsonb,
  featured boolean default false,
  published boolean default true,
  is_completed boolean not null default false,  -- true only when the work is really finished
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- New columns for project cover images and display modes
alter table public.projects add column if not exists logo text default '';
alter table public.projects add column if not exists cover_images jsonb default '[]'::jsonb;
alter table public.projects add column if not exists cover_display_mode text default 'auto' check (cover_display_mode in ('auto','phone','laptop','both'));
alter table public.projects add column if not exists project_type text default 'full' check (project_type in ('prototype','mvp','full'));

-- Optional Case Study fields (empty by default; hidden on the public page until filled)
alter table public.projects add column if not exists case_year integer;
alter table public.projects add column if not exists case_platform text check (case_platform in ('web','mobile','desktop','saas'));
alter table public.projects add column if not exists case_status text check (case_status in ('live','in_development','prototype'));
alter table public.projects add column if not exists challenge_points jsonb default '[]'::jsonb;
alter table public.projects add column if not exists solution_images jsonb default '[]'::jsonb;
alter table public.projects add column if not exists future_plans jsonb default '{}'::jsonb;
alter table public.projects add column if not exists showcase_screens jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists mockup_style text not null default 'auto';

-- Portfolio v2: data-driven mockup settings, reorderable case-study sections,
-- gallery metadata and extended project links (empty by default).
alter table public.projects add column if not exists mockup_settings jsonb not null default '{}'::jsonb;
alter table public.projects add column if not exists sections_config jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists sections_order jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists sections_visibility jsonb not null default '{}'::jsonb;
alter table public.projects add column if not exists gallery_items jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists custom_links jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists app_store_url text not null default '';
alter table public.projects add column if not exists play_store_url text not null default '';
alter table public.projects add column if not exists figma_url text not null default '';
alter table public.projects add column if not exists behance_url text not null default '';

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at before update on public.projects
for each row execute function public.set_updated_at();

-- ---------- SERVICES ----------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title jsonb default '{}'::jsonb,
  description jsonb default '{}'::jsonb,
  icon text default 'code',
  published boolean default true,
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_services_updated_at on public.services;
create trigger trg_services_updated_at before update on public.services
for each row execute function public.set_updated_at();

-- ---------- TECHNOLOGIES ----------
create table if not exists public.technologies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text default 'Tools',
  icon text default '',
  published boolean default true,
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_technologies_updated_at on public.technologies;
create trigger trg_technologies_updated_at before update on public.technologies
for each row execute function public.set_updated_at();

-- ---------- EXPERIENCES ----------
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  year text default '',
  title jsonb default '{}'::jsonb,
  place jsonb default '{}'::jsonb,
  description jsonb default '{}'::jsonb,
  published boolean default true,
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_experiences_updated_at on public.experiences;
create trigger trg_experiences_updated_at before update on public.experiences
for each row execute function public.set_updated_at();

-- ---------- DESIGNS (UI designs gallery) ----------
create table if not exists public.designs (
  id uuid primary key default gen_random_uuid(),
  title jsonb default '{}'::jsonb,
  description jsonb default '{}'::jsonb,
  image_url text default '',
  category text default 'ui',
  published boolean default true,
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_designs_updated_at on public.designs;
create trigger trg_designs_updated_at before update on public.designs
for each row execute function public.set_updated_at();

-- ---------- MESSAGES (contact form inbox) ----------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text,
  phone text,
  subject text,
  message text,
  source text default 'website',
  is_read boolean default false,
  created_at timestamptz default now()
);

-- ---------- Safe migrations (for existing databases) ----------
-- Run-safe additions for existing installs (redesign)
alter table public.settings add column if not exists profile_image_url text default '';
alter table public.settings add column if not exists cv_url text default '';
alter table public.settings add column if not exists instagram text default '';
alter table public.settings add column if not exists site_name jsonb default '{}'::jsonb;
alter table public.settings add column if not exists accent_color_2 text default '#FF2A3D';
alter table public.settings add column if not exists hero_cta_primary jsonb default '{}'::jsonb;
alter table public.settings add column if not exists hero_cta_secondary jsonb default '{}'::jsonb;
alter table public.settings add column if not exists formspree_id text default '';
alter table public.projects add column if not exists type text default 'web';
alter table public.projects add column if not exists download_url text default '';
alter table public.projects add column if not exists video_url text default '';
alter table public.projects add column if not exists is_completed boolean not null default false;

create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz default now()
);
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$
  select case
    when not exists (select 1 from public.admin_users) then auth.uid() is not null
    else exists (select 1 from public.admin_users where lower(email) = lower(coalesce(auth.jwt() ->> 'email','')))
  end;
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------- Row Level Security (RLS) ----------
alter table public.settings enable row level security;
alter table public.site_content enable row level security;
alter table public.projects enable row level security;
alter table public.services enable row level security;
alter table public.technologies enable row level security;
alter table public.experiences enable row level security;
alter table public.designs enable row level security;
alter table public.messages enable row level security;

-- Public READ (anon + authenticated) for portfolio content
drop policy if exists "Public read settings" on public.settings;
create policy "Public read settings" on public.settings for select to anon, authenticated using (true);

drop policy if exists "Public read site_content" on public.site_content;
create policy "Public read site_content" on public.site_content for select to anon, authenticated using (true);

drop policy if exists "Public read published projects" on public.projects;
-- Only finished work is public. In-progress projects are admin-only and are
-- shared with the client through the secret tracking link (get_client_project).
create policy "Public read published projects" on public.projects for select to anon, authenticated using (published = true and is_completed = true);

drop policy if exists "Public read published services" on public.services;
create policy "Public read published services" on public.services for select to anon, authenticated using (published = true);

drop policy if exists "Public read published technologies" on public.technologies;
create policy "Public read published technologies" on public.technologies for select to anon, authenticated using (published = true);

drop policy if exists "Public read published experiences" on public.experiences;
create policy "Public read published experiences" on public.experiences for select to anon, authenticated using (published = true);

drop policy if exists "Public read published designs" on public.designs;
create policy "Public read published designs" on public.designs for select to anon, authenticated using (published = true);

-- Public can INSERT messages (contact form), but cannot read/update/delete them
drop policy if exists "Public insert messages" on public.messages;
create policy "Public insert messages" on public.messages for insert to anon, authenticated with check (coalesce(is_read,false) = false and length(coalesce(name,'')) between 1 and 200 and length(coalesce(message,'')) between 1 and 5000 and length(coalesce(email,'')) <= 320);

-- Admin (authenticated) FULL access
drop policy if exists "Admin manage settings" on public.settings;
create policy "Admin manage settings" on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage site_content" on public.site_content;
create policy "Admin manage site_content" on public.site_content for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage projects" on public.projects;
create policy "Admin manage projects" on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage services" on public.services;
create policy "Admin manage services" on public.services for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage technologies" on public.technologies;
create policy "Admin manage technologies" on public.technologies for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage experiences" on public.experiences;
create policy "Admin manage experiences" on public.experiences for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage designs" on public.designs;
create policy "Admin manage designs" on public.designs for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage messages" on public.messages;
create policy "Admin manage messages" on public.messages for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Storage bucket for images ----------
-- Creates a public bucket named "portfolio" for site/admin uploads.
insert into storage.buckets (id, name, public, file_size_limit)
values ('portfolio', 'portfolio', true, 10485760)
on conflict (id) do update set public = true, file_size_limit = 10485760;

-- Storage policies (public read, authenticated upload/update/delete)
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
using (bucket_id = 'portfolio' and public.is_admin()) with check (bucket_id = 'portfolio' and public.is_admin());

drop policy if exists "Admin delete portfolio bucket" on storage.objects;
create policy "Admin delete portfolio bucket" on storage.objects
for delete to authenticated
using (bucket_id = 'portfolio' and public.is_admin());

-- ============================================
-- FINANCE + CLIENT PORTAL (admin-only data + secure client links)
-- Safe to re-run. Existing installs: run this whole file in SQL Editor.
-- ============================================

-- Project client / finance / progress fields
alter table public.projects add column if not exists client_name text default '';
alter table public.projects add column if not exists client_email text default '';
alter table public.projects add column if not exists client_phone text default '';
alter table public.projects add column if not exists company text default '';
alter table public.projects add column if not exists budget numeric(12,2) default 0;
alter table public.projects add column if not exists currency text default 'DZD';
alter table public.projects add column if not exists status text default 'inquiry';
alter table public.projects add column if not exists progress_percent integer default 0 check (progress_percent between 0 and 100);
alter table public.projects add column if not exists preview_url text default '';
alter table public.projects add column if not exists start_date date;
alter table public.projects add column if not exists deadline date;
alter table public.projects add column if not exists internal_notes text default '';
alter table public.projects add column if not exists milestones jsonb default '[]'::jsonb;

-- Lifecycle upgrade: projects already visible on the public site are finished
-- work. Mark them completed so they keep showing under the stricter policy
-- below (public = published AND is_completed).
update public.projects set is_completed = true where published = true and is_completed = false;

-- Finance defaults in settings
alter table public.settings add column if not exists default_currency text default 'DZD';
alter table public.settings add column if not exists invoice_prefix text default 'INV';
alter table public.settings add column if not exists tax_default_percent numeric(5,2) default 0;

-- Single-admin allowlist (bootstrap: while empty, any authenticated user is admin.
-- After you create your admin user, run ONCE in SQL Editor:
--   insert into public.admin_users (email) values ('YOUR_ADMIN_EMAIL_HERE') on conflict do nothing;
-- From then on, only that email can manage finance/portal data.)
-- admin_users + is_admin() are defined before the RLS section above.

-- Invoices (multiple per project supported)
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text unique not null,
  project_id uuid references public.projects(id) on delete set null,
  client_name text default '',
  client_email text default '',
  items jsonb default '[]'::jsonb,
  amount numeric(12,2) default 0,
  tax_percent numeric(5,2) default 0,
  total_amount numeric(12,2) default 0,
  currency text default 'DZD',
  status text default 'draft',
  issued_at date default current_date,
  due_at date,
  notes text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_invoices_updated_at on public.invoices;
create trigger trg_invoices_updated_at before update on public.invoices
for each row execute function public.set_updated_at();

-- Payments (income records; partial payments supported)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid references public.invoices(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  amount numeric(12,2) not null default 0,
  currency text default 'DZD',
  paid_at date default current_date,
  method text default 'bank',
  reference text default '',
  note text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at before update on public.payments
for each row execute function public.set_updated_at();

-- Client portal tokens: only the SHA-256 HASH of the link token is stored.
-- The usable plaintext link is shown to the admin once at generation time.
create table if not exists public.portal_tokens (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  token_hash text unique not null,
  expires_at timestamptz,
  revoked_at timestamptz,
  last_accessed_at timestamptz,
  created_at timestamptz default now()
);

create index if not exists idx_invoices_project on public.invoices(project_id);
create index if not exists idx_payments_invoice on public.payments(invoice_id);
create index if not exists idx_payments_paid_at on public.payments(paid_at desc);
create index if not exists idx_portal_tokens_project on public.portal_tokens(project_id);

alter table public.admin_users enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.portal_tokens enable row level security;

drop policy if exists "Admins read admin_users" on public.admin_users;
create policy "Admins read admin_users" on public.admin_users for select to authenticated using (public.is_admin());

drop policy if exists "Admin manage invoices" on public.invoices;
create policy "Admin manage invoices" on public.invoices for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage payments" on public.payments;
create policy "Admin manage payments" on public.payments for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage portal_tokens" on public.portal_tokens;
create policy "Admin manage portal_tokens" on public.portal_tokens for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Data API privileges (REQUIRED on new Supabase projects) ----------
-- New projects no longer auto-grant table access to anon/authenticated roles.
-- RLS policies above still decide WHICH rows each role can touch:
-- anon gets SELECT only on the public portfolio tables (+ INSERT on messages
-- for the contact form); authenticated (admin) gets full DML, gated per-table
-- by the policies (finance/portal tables require is_admin()).
grant select on public.settings, public.site_content, public.projects,
  public.services, public.technologies, public.experiences, public.designs to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant insert on public.messages to anon; -- contact form only; reading inbox requires admin auth (RLS)
grant usage, select on all sequences in schema public to anon, authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  revoke select on tables from anon;
notify pgrst, 'reload schema';

-- ============================================
-- OPTIONAL: seed example data (safe to skip)
-- You can manage everything from the admin panel instead.
-- ============================================
-- (No seed rows required; the site has local fallback data until you add real content.)





-- ============================================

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
  download_url, video_url, sort_order, featured, published,
  is_completed, project_type, created_at, updated_at,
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
   where id = v_project_id
     and (is_completed = true or status in ('delivered', 'completed'));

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
