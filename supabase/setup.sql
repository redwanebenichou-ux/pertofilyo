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
  token_value text,
  expires_at timestamptz,
  revoked_at timestamptz,
  last_accessed_at timestamptz,
  created_at timestamptz default now()
);

create index if not exists idx_invoices_project on public.invoices(project_id);
create index if not exists idx_payments_invoice on public.payments(invoice_id);
create index if not exists idx_payments_paid_at on public.payments(paid_at desc);
create index if not exists idx_portal_tokens_project on public.portal_tokens(project_id);

alter table public.projects add column if not exists show_ccp_info boolean not null default false;
alter table public.projects add column if not exists show_rip_info boolean not null default false;
create table if not exists public.payment_details (
  id integer primary key check (id = 1),
  holder_name text not null default '',
  ccp_number text not null default '',
  ccp_address text not null default '',
  rip text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.payment_details (id) values (1) on conflict (id) do nothing;
alter table public.payment_details enable row level security;
drop policy if exists "Admin manage payment_details" on public.payment_details;
create policy "Admin manage payment_details" on public.payment_details
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.payment_details from public, anon;
grant select, insert, update, delete on public.payment_details to authenticated;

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
    'logo', coalesce(nullif(p.logo,''), p.image_url, ''),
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


-- ============================================
-- CLIENT WORKSPACE (fresh-install parity)
-- ============================================
-- Everything below is identical to supabase/upgrade-client-workspace.sql
-- (minus its header). Fresh installs run this setup.sql only and get the
-- full client workspace; existing databases run, in exact order:
-- upgrade-portfolio-v2.sql -> upgrade-tracking.sql ->
-- upgrade-admin-hardening.sql -> upgrade-client-workspace.sql.
-- Do not run the older upgrades after this section.
-- ============================================

begin;

create extension if not exists "pgcrypto";

-- ---------- 1) Extend existing tables ----------
-- Multiple portal links per project are now intentional (owner / viewer /
-- finance, each optionally PIN-protected), so the hardening upgrade's
-- one-active-link-per-project unique index must go.
drop index if exists public.idx_portal_tokens_one_active;

alter table public.portal_tokens add column if not exists label text not null default '';
alter table public.portal_tokens add column if not exists role text not null default 'owner';
alter table public.portal_tokens add column if not exists pin_hash text;
alter table public.portal_tokens add column if not exists pin_failed_attempts integer not null default 0;
alter table public.portal_tokens add column if not exists pin_locked_until timestamptz;
alter table public.portal_tokens add column if not exists updated_at timestamptz not null default now();

update public.portal_tokens set role = 'owner' where role is null or role not in ('owner', 'viewer', 'finance');
update public.portal_tokens set label = '' where label is null;
update public.portal_tokens set pin_failed_attempts = 0 where pin_failed_attempts is null or pin_failed_attempts < 0;
alter table public.portal_tokens alter column role set default 'owner';
alter table public.portal_tokens alter column role set not null;
alter table public.portal_tokens alter column label set default '';
alter table public.portal_tokens alter column label set not null;
alter table public.portal_tokens alter column pin_failed_attempts set default 0;
alter table public.portal_tokens alter column pin_failed_attempts set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'portal_tokens_role_check') then
    alter table public.portal_tokens add constraint portal_tokens_role_check
      check (role in ('owner', 'viewer', 'finance'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'portal_tokens_pin_hash_check') then
    alter table public.portal_tokens add constraint portal_tokens_pin_hash_check
      check (pin_hash is null or pin_hash ~ '^[0-9a-f]{64}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'portal_tokens_pin_attempts_check') then
    alter table public.portal_tokens add constraint portal_tokens_pin_attempts_check
      check (pin_failed_attempts >= 0);
  end if;
end $$;

create index if not exists idx_portal_tokens_project_active
  on public.portal_tokens(project_id, role) where revoked_at is null;

drop trigger if exists trg_portal_tokens_updated_at on public.portal_tokens;
create trigger trg_portal_tokens_updated_at before update on public.portal_tokens
for each row execute function public.set_updated_at();

alter table public.projects add column if not exists warranty_start_date date;
alter table public.projects add column if not exists warranty_end_date date;
alter table public.projects add column if not exists payment_link text not null default '';
alter table public.projects add column if not exists support_enabled boolean not null default true;
update public.projects set payment_link = '' where payment_link is null;
update public.projects set support_enabled = true where support_enabled is null;
alter table public.projects alter column payment_link set default '';
alter table public.projects alter column payment_link set not null;
alter table public.projects alter column support_enabled set default true;
alter table public.projects alter column support_enabled set not null;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'projects_warranty_dates_check') then
    alter table public.projects add constraint projects_warranty_dates_check
      check (warranty_start_date is null or warranty_end_date is null
             or warranty_end_date >= warranty_start_date);
  end if;
end $$;

alter table public.invoices add column if not exists payment_link text not null default '';
update public.invoices set payment_link = '' where payment_link is null;
alter table public.invoices alter column payment_link set default '';
alter table public.invoices alter column payment_link set not null;

alter table public.project_messages add column if not exists attachment_url text not null default '';
alter table public.project_messages add column if not exists attachment_name text not null default '';
alter table public.project_messages add column if not exists attachment_size bigint not null default 0;
alter table public.project_messages add column if not exists attachment_type text not null default '';
alter table public.project_messages add column if not exists reply_to_id uuid;
alter table public.project_messages add column if not exists read_by_client_at timestamptz;
alter table public.project_messages add column if not exists read_by_admin_at timestamptz;
update public.project_messages
   set attachment_url = coalesce(attachment_url, ''),
       attachment_name = coalesce(attachment_name, ''),
       attachment_size = coalesce(attachment_size, 0),
       attachment_type = coalesce(attachment_type, '');
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'project_messages_attachment_size_check') then
    alter table public.project_messages add constraint project_messages_attachment_size_check
      check (attachment_size between 0 and 10485760);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'project_messages_reply_to_fk') then
    alter table public.project_messages add constraint project_messages_reply_to_fk
      foreign key (reply_to_id) references public.project_messages(id) on delete set null;
  end if;
end $$;
create index if not exists idx_project_messages_reply_to on public.project_messages(reply_to_id);
create index if not exists idx_project_messages_unread_client
  on public.project_messages(project_id) where author_role = 'admin' and read_by_client_at is null;

alter table public.project_files add column if not exists version text not null default '';
alter table public.project_files add column if not exists uploaded_by text not null default 'admin';
alter table public.project_files add column if not exists storage_path text not null default '';
alter table public.project_files add column if not exists mime_type text not null default '';
alter table public.project_files add column if not exists file_size bigint not null default 0;
update public.project_files
   set version = coalesce(version, ''),
       uploaded_by = case when uploaded_by in ('admin', 'client', 'system') then uploaded_by else 'admin' end,
       storage_path = coalesce(storage_path, ''),
       mime_type = coalesce(mime_type, ''),
       file_size = coalesce(file_size, 0);
do $$
declare
  v_con text;
begin
  -- Expand the category check safely: drop any existing category check
  -- (old list or a previous run of this file), then add the full list.
  for v_con in
    select conname from pg_constraint
     where conrelid = 'public.project_files'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%category%'
  loop
    execute format('alter table public.project_files drop constraint %I', v_con);
  end loop;
  alter table public.project_files add constraint project_files_category_check
    check (category in ('requirements', 'designs', 'mockups', 'pdf', 'screens', 'doc', 'final',
                        'client_upload', 'payment_proof', 'support', 'contract', 'other'));
  if not exists (select 1 from pg_constraint where conname = 'project_files_file_size_check') then
    alter table public.project_files add constraint project_files_file_size_check
      check (file_size between 0 and 10485760);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'project_files_uploaded_by_check') then
    alter table public.project_files add constraint project_files_uploaded_by_check
      check (uploaded_by in ('admin', 'client', 'system'));
  end if;
end $$;

-- ---------- 2) Client workspace tables ----------
create table if not exists public.client_approvals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null default '',
  description text not null default '',
  kind text not null default 'general',
  version_label text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'changes_requested', 'cancelled')),
  due_at timestamptz,
  decision_note text not null default '',
  decided_at timestamptz,
  decided_by_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.client_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null default '',
  instructions text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'submitted', 'accepted', 'redo', 'cancelled')),
  due_at timestamptz,
  requires_file boolean not null default false,
  submission_text text not null default '',
  submission_url text not null default '',
  submission_file_name text not null default '',
  submitted_at timestamptz,
  review_note text not null default '',
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.feedback_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  parent_id uuid references public.feedback_comments(id) on delete cascade,
  preview_version text not null default '',
  screen_label text not null default '',
  image_url text not null default '',
  pin_x numeric(5,2) check (pin_x is null or pin_x between 0 and 100),
  pin_y numeric(5,2) check (pin_y is null or pin_y between 0 and 100),
  author_role text not null default 'client' check (author_role in ('client', 'admin')),
  body text not null default '',
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.change_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null default '',
  description text not null default '',
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'submitted'
    check (status in ('submitted', 'quoted', 'accepted', 'rejected', 'in_progress', 'done', 'cancelled')),
  attachment_url text not null default '',
  attachment_name text not null default '',
  quote_amount numeric(12,2) check (quote_amount is null or quote_amount >= 0),
  quote_currency text not null default 'DZD',
  quote_days integer check (quote_days is null or quote_days >= 0),
  quote_note text not null default '',
  quoted_at timestamptz,
  decision_note text not null default '',
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.client_notifications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  audience text not null check (audience in ('client', 'admin')),
  kind text not null default 'general',
  title text not null default '',
  body text not null default '',
  entity_type text not null default '',
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null default '',
  starts_at timestamptz,
  ends_at timestamptz,
  meeting_url text not null default '',
  location text not null default '',
  notes text not null default '',
  status text not null default 'proposed'
    check (status in ('proposed', 'confirmed', 'reschedule_requested', 'cancelled', 'completed')),
  client_note text not null default '',
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_at is null or ends_at is null or ends_at >= starts_at)
);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null default '',
  scope text not null default '',
  terms text not null default '',
  amount numeric(12,2) not null default 0 check (amount >= 0),
  currency text not null default 'DZD',
  valid_until date,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'accepted', 'rejected', 'expired', 'cancelled')),
  accepted_name text not null default '',
  decision_note text not null default '',
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_installments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete cascade,
  title text not null default '',
  amount numeric(12,2) not null default 0 check (amount >= 0),
  currency text not null default 'DZD',
  due_at timestamptz,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'overdue', 'cancelled')),
  paid_at timestamptz,
  payment_link text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_proofs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  installment_id uuid references public.payment_installments(id) on delete set null,
  amount numeric(12,2) not null default 0 check (amount >= 0),
  currency text not null default 'DZD',
  reference text not null default '',
  note text not null default '',
  file_url text not null default '',
  file_name text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  review_note text not null default '',
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.delivery_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null default '',
  description text not null default '',
  status text not null default 'pending' check (status in ('pending', 'checked', 'confirmed')),
  sort_order integer not null default 0,
  checked_at timestamptz,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  subject text not null default '',
  category text not null default 'general',
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'waiting_client', 'resolved', 'closed')),
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  author_role text not null default 'client' check (author_role in ('client', 'admin')),
  body text not null default '',
  attachment_url text not null default '',
  attachment_name text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portal_audit_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  token_id uuid references public.portal_tokens(id) on delete set null,
  actor_role text not null default 'owner'
    check (actor_role in ('owner', 'viewer', 'finance', 'admin', 'system')),
  event_type text not null default '',
  entity_type text not null default '',
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.satisfaction_reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.projects(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  review_text text not null default '',
  testimonial_consent boolean not null default false,
  display_name text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- 3) Indexes, updated_at triggers, RLS ----------
create index if not exists idx_client_approvals_project on public.client_approvals(project_id, status, due_at);
create index if not exists idx_client_tasks_project on public.client_tasks(project_id, status, due_at);
create index if not exists idx_feedback_comments_project on public.feedback_comments(project_id, created_at);
create index if not exists idx_feedback_comments_parent on public.feedback_comments(parent_id);
create index if not exists idx_change_requests_project on public.change_requests(project_id, status, created_at desc);
create index if not exists idx_client_notifications_project
  on public.client_notifications(project_id, audience, read_at, created_at desc);
create index if not exists idx_meetings_project on public.meetings(project_id, starts_at);
create index if not exists idx_quotes_project on public.quotes(project_id, status, created_at desc);
create index if not exists idx_payment_installments_project on public.payment_installments(project_id, status, due_at);
create index if not exists idx_payment_installments_invoice on public.payment_installments(invoice_id);
create index if not exists idx_payment_proofs_project on public.payment_proofs(project_id, status, created_at desc);
create index if not exists idx_payment_proofs_invoice on public.payment_proofs(invoice_id);
create index if not exists idx_payment_proofs_installment on public.payment_proofs(installment_id);
create index if not exists idx_delivery_items_project on public.delivery_items(project_id, sort_order, created_at);
create index if not exists idx_support_tickets_project on public.support_tickets(project_id, status, last_message_at desc);
create index if not exists idx_support_messages_ticket on public.support_messages(ticket_id, created_at);
create index if not exists idx_support_messages_project on public.support_messages(project_id, created_at desc);
create index if not exists idx_portal_audit_project on public.portal_audit_events(project_id, created_at desc);
create index if not exists idx_portal_audit_token on public.portal_audit_events(token_id, created_at desc);

do $$
declare
  t text;
begin
  foreach t in array array[
    'client_approvals', 'client_tasks', 'feedback_comments', 'change_requests',
    'client_notifications', 'meetings', 'quotes', 'payment_installments',
    'payment_proofs', 'delivery_items', 'support_tickets', 'support_messages',
    'portal_audit_events', 'satisfaction_reviews'
  ] loop
    execute format('drop trigger if exists %I on public.%I', 'trg_' || t || '_updated_at', t);
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      'trg_' || t || '_updated_at', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', 'Admin manage ' || t, t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      'Admin manage ' || t, t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke all on public.%I from public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Extended existing sensitive tables stay admin-only at the table level too.
revoke all on public.portal_tokens, public.invoices, public.project_messages, public.project_files from anon;
revoke all on public.portal_tokens, public.invoices, public.project_messages, public.project_files from public;
grant select, insert, update, delete
  on public.portal_tokens, public.invoices, public.project_messages, public.project_files to authenticated;

-- Keep a support ticket's activity/status in sync whoever writes the message
-- (client RPC or admin dashboard direct insert).
create or replace function public.cw_touch_support_ticket()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.support_tickets
     set last_message_at = new.created_at,
         status = case
           when status = 'closed' then status
           when new.author_role = 'admin' and status in ('open', 'in_progress') then 'waiting_client'
           when new.author_role = 'client' and status in ('waiting_client', 'resolved') then 'in_progress'
           else status
         end,
         updated_at = now()
   where id = new.ticket_id;
  return new;
end;
$$;
revoke all on function public.cw_touch_support_ticket() from public, anon, authenticated;
drop trigger if exists trg_support_messages_touch_ticket on public.support_messages;
create trigger trg_support_messages_touch_ticket after insert on public.support_messages
for each row execute function public.cw_touch_support_ticket();

-- Stamp delivery checklist transitions whoever performs them.
create or replace function public.cw_delivery_timestamps()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'checked' and old.status is distinct from 'checked' then
    new.checked_at = coalesce(new.checked_at, now());
  end if;
  if new.status = 'confirmed' and old.status is distinct from 'confirmed' then
    new.checked_at = coalesce(new.checked_at, now());
    new.confirmed_at = coalesce(new.confirmed_at, now());
  end if;
  if new.status = 'pending' and old.status is distinct from 'pending' then
    new.checked_at = null;
    new.confirmed_at = null;
  end if;
  return new;
end;
$$;
revoke all on function public.cw_delivery_timestamps() from public, anon, authenticated;
drop trigger if exists trg_delivery_items_timestamps on public.delivery_items;
create trigger trg_delivery_items_timestamps before update on public.delivery_items
for each row execute function public.cw_delivery_timestamps();

-- ---------- 4) Private Storage bucket (optional Edge Function backend) ----------
-- Created only when the Supabase Storage schema is present. The bucket is
-- PRIVATE and gets no anon policies: clients reach objects exclusively
-- through short-lived signed URLs from the client-files Edge Function.
-- The allowlisted admin may manage objects directly from the dashboard/API.
do $$
declare
  v_mimes text[] := array[
    'application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif',
    'text/plain', 'text/csv', 'application/zip',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'video/mp4', 'video/webm', 'audio/mpeg', 'audio/wav'
  ];
begin
  if exists (select 1 from pg_namespace where nspname = 'storage')
     and to_regclass('storage.buckets') is not null then
    if exists (select 1 from information_schema.columns
                where table_schema = 'storage' and table_name = 'buckets'
                  and column_name = 'allowed_mime_types')
       and exists (select 1 from information_schema.columns
                where table_schema = 'storage' and table_name = 'buckets'
                  and column_name = 'file_size_limit') then
      execute 'insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
               values ($1, $2, false, $3, $4)
               on conflict (id) do update
                 set public = false, file_size_limit = excluded.file_size_limit,
                     allowed_mime_types = excluded.allowed_mime_types'
        using 'client-private', 'client-private', 10485760, v_mimes;
    else
      execute 'insert into storage.buckets (id, name, public) values ($1, $2, false)
               on conflict (id) do update set public = false'
        using 'client-private', 'client-private';
    end if;
  end if;

  if to_regclass('storage.objects') is not null then
    execute 'drop policy if exists "Admin read client-private bucket" on storage.objects';
    execute 'create policy "Admin read client-private bucket" on storage.objects
               for select to authenticated
               using (bucket_id = ''client-private'' and public.is_admin())';
    execute 'drop policy if exists "Admin upload client-private bucket" on storage.objects';
    execute 'create policy "Admin upload client-private bucket" on storage.objects
               for insert to authenticated
               with check (bucket_id = ''client-private'' and public.is_admin())';
    execute 'drop policy if exists "Admin update client-private bucket" on storage.objects';
    execute 'create policy "Admin update client-private bucket" on storage.objects
               for update to authenticated
               using (bucket_id = ''client-private'' and public.is_admin())
               with check (bucket_id = ''client-private'' and public.is_admin())';
    execute 'drop policy if exists "Admin delete client-private bucket" on storage.objects';
    execute 'create policy "Admin delete client-private bucket" on storage.objects
               for delete to authenticated
               using (bucket_id = ''client-private'' and public.is_admin())';
  end if;
end $$;

-- ---------- 5) Internal helpers (never callable by anon/authenticated) ----------
create or replace function public.cw_fail(p_code text, p_message text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  raise exception '%:%', p_code, p_message using errcode = 'P0001';
end;
$$;

create or replace function public.cw_uuid(p_text text)
returns uuid
language sql
immutable
security definer
set search_path = public
as $$
  select case
    when p_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then p_text::uuid else null end;
$$;

-- First present UUID among payload keys; malformed values are an error,
-- absent values return null so callers decide whether the id is required.
create or replace function public.cw_payload_uuid(p_payload jsonb, p_keys text[])
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text;
  v_raw text;
  v_id uuid;
begin
  foreach v_key in array p_keys loop
    if p_payload ? v_key and coalesce(p_payload ->> v_key, '') <> '' then
      v_raw := p_payload ->> v_key;
      v_id := public.cw_uuid(v_raw);
      if v_id is null then
        perform public.cw_fail('validation_error', v_key || ' must be a valid id');
      end if;
      return v_id;
    end if;
  end loop;
  return null;
end;
$$;

create or replace function public.cw_text(
  p_payload jsonb, p_key text, p_max integer,
  p_required boolean default false, p_default text default ''
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_value text;
begin
  if p_payload ? p_key and jsonb_typeof(p_payload -> p_key) not in ('string', 'null') then
    perform public.cw_fail('validation_error', p_key || ' must be text');
  end if;
  v_value := trim(coalesce(p_payload ->> p_key, p_default, ''));
  if length(v_value) > p_max then
    perform public.cw_fail('validation_error', p_key || ' is too long (max ' || p_max || ')');
  end if;
  if p_required and v_value = '' then
    perform public.cw_fail('validation_error', p_key || ' is required');
  end if;
  return v_value;
end;
$$;

create or replace function public.cw_bool(p_payload jsonb, p_key text, p_default boolean default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (p_payload ? p_key) or jsonb_typeof(p_payload -> p_key) = 'null' then
    return p_default;
  end if;
  if jsonb_typeof(p_payload -> p_key) = 'boolean' then
    return (p_payload ->> p_key)::boolean;
  end if;
  if lower(p_payload ->> p_key) in ('true', 'false') then
    return lower(p_payload ->> p_key) = 'true';
  end if;
  perform public.cw_fail('validation_error', p_key || ' must be a boolean');
  return p_default;
end;
$$;

create or replace function public.cw_numeric(p_payload jsonb, p_key text)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_raw text := p_payload ->> p_key;
begin
  if v_raw is null or trim(v_raw) = '' then
    return null;
  end if;
  if trim(v_raw) !~ '^-?[0-9]+(\.[0-9]+)?$' then
    perform public.cw_fail('validation_error', p_key || ' must be a number');
  end if;
  return trim(v_raw)::numeric;
end;
$$;

create or replace function public.cw_mime_allowed(p_mime text)
returns boolean
language sql
immutable
security definer
set search_path = public
as $$
  select lower(trim(coalesce(p_mime, ''))) in (
    'application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif',
    'text/plain', 'text/csv', 'application/zip',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'video/mp4', 'video/webm', 'audio/mpeg', 'audio/wav'
  );
$$;

-- A client-supplied reference is either an http(s) URL or a private-storage
-- path inside this project's own folder ("<project_id>/..."). Anything else
-- (javascript:, data:, ../, another project's path) is rejected.
create or replace function public.cw_url(
  p_value text, p_project_id uuid,
  p_required boolean default false, p_field text default 'url'
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_value text := trim(coalesce(p_value, ''));
begin
  if v_value = '' then
    if p_required then
      perform public.cw_fail('validation_error', p_field || ' is required');
    end if;
    return '';
  end if;
  if length(v_value) > 2048 or v_value ~ '[[:space:][:cntrl:]]' then
    perform public.cw_fail('validation_error', p_field || ' is not a valid URL or storage path');
  end if;
  if v_value ~* '^https?://[^/[:space:]]+(\S*)$' then
    return v_value;
  end if;
  if v_value like p_project_id::text || '/%'
     and v_value !~ '(^|/)\.\.(/|$)'
     and v_value ~ '^[A-Za-z0-9][A-Za-z0-9._/-]*$' then
    return v_value;
  end if;
  perform public.cw_fail('validation_error', p_field || ' must be an http(s) URL or a storage path for this project');
  return '';
end;
$$;

-- Validate optional file metadata carried in a payload (any of the key
-- spellings the UI may use). Size cap is 10 MiB; MIME, when present, must be
-- on the allowlist shared with the client-private bucket.
create or replace function public.cw_validate_file_meta(p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_size numeric;
  v_mime text;
  v_key text;
begin
  foreach v_key in array array['file_size', 'attachment_size', 'size'] loop
    v_size := public.cw_numeric(p_payload, v_key);
    if v_size is not null then
      if v_size < 0 or v_size > 10485760 or v_size <> floor(v_size) then
        perform public.cw_fail('validation_error', v_key || ' must be between 0 and 10485760 bytes');
      end if;
      exit;
    end if;
  end loop;
  foreach v_key in array array['mime_type', 'attachment_type', 'file_type'] loop
    v_mime := trim(coalesce(p_payload ->> v_key, ''));
    if v_mime <> '' then
      if not public.cw_mime_allowed(v_mime) then
        perform public.cw_fail('validation_error', v_key || ' is not an allowed file type');
      end if;
      exit;
    end if;
  end loop;
end;
$$;

create or replace function public.cw_file_size(p_payload jsonb)
returns bigint
language sql
security definer
set search_path = public
as $$
  select coalesce(
    public.cw_numeric(p_payload, 'file_size'),
    public.cw_numeric(p_payload, 'attachment_size'),
    public.cw_numeric(p_payload, 'size'), 0)::bigint;
$$;

create or replace function public.cw_file_mime(p_payload jsonb)
returns text
language sql
security definer
set search_path = public
as $$
  select lower(trim(coalesce(
    nullif(p_payload ->> 'mime_type', ''),
    nullif(p_payload ->> 'attachment_type', ''),
    nullif(p_payload ->> 'file_type', ''), '')));
$$;

create or replace function public.cw_audit(
  p_project_id uuid, p_token_id uuid, p_role text, p_event text,
  p_entity_type text default '', p_entity_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.portal_audit_events
    (project_id, token_id, actor_role, event_type, entity_type, entity_id, metadata)
  values (p_project_id, p_token_id, p_role, p_event,
          coalesce(p_entity_type, ''), p_entity_id, coalesce(p_metadata, '{}'::jsonb));
$$;

create or replace function public.cw_notify_admin(
  p_project_id uuid, p_kind text, p_title text, p_body text,
  p_entity_type text default '', p_entity_id uuid default null
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.client_notifications
    (project_id, audience, kind, title, body, entity_type, entity_id)
  values (p_project_id, 'admin', p_kind, left(p_title, 300), left(coalesce(p_body, ''), 2000),
          coalesce(p_entity_type, ''), p_entity_id);
$$;

-- Per-project hourly caps on client-created content.
create or replace function public.cw_rate_limit(p_project_id uuid, p_kind text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
  v_limit integer := 60;
begin
  if p_kind = 'feedback' then
    v_limit := 30;
    select count(*) into v_count from public.feedback_comments
     where project_id = p_project_id and author_role = 'client'
       and created_at > now() - interval '1 hour';
  elsif p_kind = 'change_request' then
    v_limit := 10;
    select count(*) into v_count from public.change_requests
     where project_id = p_project_id and created_at > now() - interval '1 hour';
  elsif p_kind = 'support_ticket' then
    v_limit := 10;
    select count(*) into v_count from public.support_tickets
     where project_id = p_project_id and created_at > now() - interval '1 hour';
  elsif p_kind = 'support_message' then
    v_limit := 60;
    select count(*) into v_count from public.support_messages
     where project_id = p_project_id and author_role = 'client'
       and created_at > now() - interval '1 hour';
  elsif p_kind = 'message' then
    v_limit := 60;
    select count(*) into v_count from public.project_messages
     where project_id = p_project_id and author_role = 'client'
       and created_at > now() - interval '1 hour';
  elsif p_kind = 'payment_proof' then
    v_limit := 20;
    select count(*) into v_count from public.payment_proofs
     where project_id = p_project_id and created_at > now() - interval '1 hour';
  elsif p_kind = 'file_register' then
    v_limit := 30;
    select count(*) into v_count from public.portal_audit_events
     where project_id = p_project_id and event_type = 'file_register'
       and created_at > now() - interval '1 hour';
  elsif p_kind = 'download_audit' then
    v_limit := 240;
    select count(*) into v_count from public.portal_audit_events
     where project_id = p_project_id and event_type = 'download_audit'
       and created_at > now() - interval '1 hour';
  end if;
  if v_count >= v_limit then
    perform public.cw_fail('rate_limited', 'Too many ' || p_kind || ' submissions in the last hour; try again later');
  end if;
end;
$$;

revoke all on function public.cw_fail(text, text) from public, anon, authenticated;
revoke all on function public.cw_uuid(text) from public, anon, authenticated;
revoke all on function public.cw_payload_uuid(jsonb, text[]) from public, anon, authenticated;
revoke all on function public.cw_text(jsonb, text, integer, boolean, text) from public, anon, authenticated;
revoke all on function public.cw_bool(jsonb, text, boolean) from public, anon, authenticated;
revoke all on function public.cw_numeric(jsonb, text) from public, anon, authenticated;
revoke all on function public.cw_mime_allowed(text) from public, anon, authenticated;
revoke all on function public.cw_url(text, uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.cw_validate_file_meta(jsonb) from public, anon, authenticated;
revoke all on function public.cw_file_size(jsonb) from public, anon, authenticated;
revoke all on function public.cw_file_mime(jsonb) from public, anon, authenticated;
revoke all on function public.cw_audit(uuid, uuid, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.cw_notify_admin(uuid, text, text, text, text, uuid) from public, anon, authenticated;
revoke all on function public.cw_rate_limit(uuid, text) from public, anon, authenticated;

-- ---------- 6) Portal access validation (token + optional PIN) ----------
-- Returns one row on success, no rows for an invalid/expired/revoked token,
-- a missing/wrong PIN, or an active PIN lockout. Wrong PINs increment the
-- failure counter; 5 failures lock PIN entry for 15 minutes. A correct PIN
-- (or a token without a PIN) resets the counter. Callers that must tell
-- "PIN required" apart from "invalid link" pre-check pin_hash/lock state
-- before calling this (see get_client_workspace / client_workspace_action).
-- Internal only: execute is revoked from public/anon/authenticated.
create or replace function public.validate_portal_access(p_token text, p_pin text default '')
returns table (token_id uuid, project_id uuid, role text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_project_id uuid;
  v_role text;
  v_pin_hash text;
  v_attempts integer;
  v_locked_until timestamptz;
  v_expires timestamptz;
begin
  if p_token is null or length(p_token) < 20 then
    return;
  end if;

  select pt.id, pt.project_id, pt.role, pt.pin_hash,
         pt.pin_failed_attempts, pt.pin_locked_until, pt.expires_at
    into v_id, v_project_id, v_role, v_pin_hash, v_attempts, v_locked_until, v_expires
    from public.portal_tokens pt
   where pt.token_hash = encode(digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex')
     and pt.revoked_at is null
   for update;

  if not found then
    return;
  end if;
  if v_expires is not null and v_expires < now() then
    return;
  end if;

  if v_pin_hash is not null then
    if v_locked_until is not null and v_locked_until > now() then
      return;
    end if;
    if coalesce(p_pin, '') = '' then
      return;
    end if;
    if encode(digest(convert_to('red1-pin:' || p_pin, 'UTF8'), 'sha256'), 'hex') <> v_pin_hash then
      v_attempts := coalesce(v_attempts, 0) + 1;
      update public.portal_tokens
         set pin_failed_attempts = v_attempts,
             pin_locked_until = case when v_attempts >= 5
                                     then now() + interval '15 minutes'
                                     else pin_locked_until end
       where id = v_id;
      return;
    end if;
  end if;

  if coalesce(v_attempts, 0) <> 0 or v_locked_until is not null then
    update public.portal_tokens
       set pin_failed_attempts = 0, pin_locked_until = null
     where id = v_id;
  end if;

  return query select v_id, v_project_id, coalesce(v_role, 'owner');
end;
$$;
revoke all on function public.validate_portal_access(text, text) from public, anon, authenticated;

-- ---------- 7) Legacy get_client_project: PIN/role-aware wrapper ----------
-- The original tracking implementation is renamed to
-- get_client_project_core (internal, execute revoked) and the public name
-- becomes a wrapper that refuses PIN-protected and finance links, so the
-- old token-only RPC cannot bypass the workspace rules. Owner/viewer links
-- without a PIN keep working exactly as before.
do $$
begin
  if to_regprocedure('public.get_client_project_core(text)') is null then
    if to_regprocedure('public.get_client_project(text)') is null then
      raise exception 'get_client_project(text) not found. Run upgrade-tracking.sql (or setup.sql) before upgrade-client-workspace.sql.';
    end if;
    alter function public.get_client_project(text) rename to get_client_project_core;
  end if;
end $$;
revoke all on function public.get_client_project_core(text) from public, anon, authenticated;

create or replace function public.get_client_project(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_pin_hash text;
  v_role text;
begin
  if p_token is null or length(p_token) < 20 then
    return null;
  end if;
  select pt.pin_hash, pt.role into v_pin_hash, v_role
    from public.portal_tokens pt
   where pt.token_hash = encode(digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex')
     and pt.revoked_at is null;
  if found and (v_pin_hash is not null or coalesce(v_role, 'owner') = 'finance') then
    return null;
  end if;
  return public.get_client_project_core(p_token);
end;
$$;
revoke all on function public.get_client_project(text) from public;
grant execute on function public.get_client_project(text) to anon, authenticated;

-- ---------- 8) get_client_workspace(token, pin) ----------
-- Returns:
--   null                                  invalid / expired / revoked link
--   {"pin_required": true, "locked_until": <timestamptz|null>}
--                                         PIN missing, wrong, or locked out
--   otherwise the legacy get_client_project payload merged with the
--   workspace object (also mirrored at top level for convenience):
--   role, pin_required=false, warranty dates, payment_link,
--   support_enabled, approvals, tasks, feedback, change_requests,
--   notifications (client audience), meetings, quotes (sent and later;
--   drafts/cancelled hidden), installments, proofs, delivery_items,
--   support_tickets (each with nested messages), review, enhanced
--   files/messages/invoices arrays, and unread_counts.
-- Finance links receive the core payload plus finance arrays only:
-- approvals/tasks/feedback/change_requests/quotes/meetings/delivery_items/
-- support_tickets come back empty and review is null.
create or replace function public.get_client_workspace(p_token text, p_pin text default '')
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_token_id uuid;
  v_project_id uuid;
  v_role text;
  v_pin_hash text;
  v_locked_until timestamptz;
  v_expires timestamptz;
  v_prev_access timestamptz;
  v_core jsonb;
  v_workspace jsonb;
  v_progress integer;
  v_delivery_ready boolean;
  v_is_finance boolean;
begin
  if p_token is null or length(p_token) < 20 then
    return null;
  end if;
  v_hash := encode(digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');

  select pt.id, pt.project_id, pt.role, pt.pin_hash, pt.pin_locked_until,
         pt.expires_at, pt.last_accessed_at
    into v_token_id, v_project_id, v_role, v_pin_hash, v_locked_until,
         v_expires, v_prev_access
    from public.portal_tokens pt
   where pt.token_hash = v_hash and pt.revoked_at is null;

  if not found then
    return null;
  end if;
  if v_expires is not null and v_expires < now() then
    return null;
  end if;

  -- PIN gate first, so the UI can prompt instead of showing "invalid link".
  if v_pin_hash is not null then
    if v_locked_until is not null and v_locked_until > now() then
      return jsonb_build_object('pin_required', true, 'locked_until', v_locked_until);
    end if;
    if coalesce(p_pin, '') = '' then
      return jsonb_build_object('pin_required', true, 'locked_until', null);
    end if;
  end if;

  select va.token_id, va.project_id, va.role
    into v_token_id, v_project_id, v_role
    from public.validate_portal_access(p_token, coalesce(p_pin, '')) va;

  if not found then
    -- Wrong PIN (failure already counted / possibly just locked), or the
    -- token changed under us. Report the fresh lock state when a PIN exists.
    select pt.pin_hash, pt.pin_locked_until into v_pin_hash, v_locked_until
      from public.portal_tokens pt
     where pt.token_hash = v_hash and pt.revoked_at is null;
    if found and v_pin_hash is not null then
      return jsonb_build_object(
        'pin_required', true,
        'locked_until', case when v_locked_until is not null and v_locked_until > now()
                             then v_locked_until else null end);
    end if;
    return null;
  end if;

  v_role := coalesce(v_role, 'owner');
  v_is_finance := (v_role = 'finance');

  v_core := public.get_client_project_core(p_token);
  if v_core is null then
    return null;
  end if;
  v_progress := coalesce((v_core ->> 'progress_percent')::integer, 0);
  v_delivery_ready := coalesce((v_core -> 'delivery' ->> 'ready')::boolean, false);

  -- Audit access at most once per 10 minutes per token (previous
  -- last_accessed_at was captured before the core RPC refreshed it).
  if v_prev_access is null or v_prev_access < now() - interval '10 minutes' then
    perform public.cw_audit(v_project_id, v_token_id, v_role, 'portal_access', 'portal_token', v_token_id);
  end if;

  select jsonb_build_object(
    'role', v_role,
    'pin_required', false,
    'warranty_start_date', p.warranty_start_date,
    'warranty_end_date', p.warranty_end_date,
    'warranty', jsonb_build_object(
      'start_date', p.warranty_start_date, 'end_date', p.warranty_end_date),
    'payment_link', coalesce(p.payment_link, ''),
    'support_enabled', coalesce(p.support_enabled, true),

    'approvals', case when v_is_finance then '[]'::jsonb else coalesce((
      select jsonb_agg(to_jsonb(a) order by a.due_at nulls last, a.created_at desc)
        from public.client_approvals a where a.project_id = p.id), '[]'::jsonb) end,
    'tasks', case when v_is_finance then '[]'::jsonb else coalesce((
      select jsonb_agg(to_jsonb(t) order by t.due_at nulls last, t.created_at desc)
        from public.client_tasks t where t.project_id = p.id), '[]'::jsonb) end,
    'feedback', case when v_is_finance then '[]'::jsonb else coalesce((
      select jsonb_agg(to_jsonb(f) order by f.created_at)
        from public.feedback_comments f where f.project_id = p.id), '[]'::jsonb) end,
    'change_requests', case when v_is_finance then '[]'::jsonb else coalesce((
      select jsonb_agg(to_jsonb(c) order by c.created_at desc)
        from public.change_requests c where c.project_id = p.id), '[]'::jsonb) end,
    'notifications', coalesce((
      select jsonb_agg(to_jsonb(n) order by n.created_at desc)
        from (select * from public.client_notifications
               where project_id = p.id and audience = 'client'
               order by created_at desc limit 100) n), '[]'::jsonb),
    'meetings', case when v_is_finance then '[]'::jsonb else coalesce((
      select jsonb_agg(to_jsonb(m) order by m.starts_at nulls last, m.created_at desc)
        from public.meetings m where m.project_id = p.id), '[]'::jsonb) end,
    'quotes', case when v_is_finance then '[]'::jsonb else coalesce((
      select jsonb_agg(
               to_jsonb(q) || jsonb_build_object('status',
                 case when q.status = 'sent' and q.valid_until is not null
                           and q.valid_until < current_date
                      then 'expired' else q.status end)
               order by q.created_at desc)
        from public.quotes q
       where q.project_id = p.id
         and q.status in ('sent', 'accepted', 'rejected', 'expired')), '[]'::jsonb) end,
    'installments', coalesce((
      select jsonb_agg(
               to_jsonb(i) || jsonb_build_object('status',
                 case when i.status = 'pending' and i.due_at is not null and i.due_at < now()
                      then 'overdue' else i.status end)
               order by i.due_at nulls last, i.created_at)
        from public.payment_installments i where i.project_id = p.id), '[]'::jsonb),
    'proofs', coalesce((
      select jsonb_agg(to_jsonb(pr) order by pr.created_at desc)
        from public.payment_proofs pr where pr.project_id = p.id), '[]'::jsonb),
    'delivery_items', case when v_is_finance then '[]'::jsonb else coalesce((
      select jsonb_agg(to_jsonb(d) order by d.sort_order, d.created_at)
        from public.delivery_items d where d.project_id = p.id), '[]'::jsonb) end,
    'support_tickets', case when v_is_finance then '[]'::jsonb else coalesce((
      select jsonb_agg(
               to_jsonb(tk) || jsonb_build_object('messages', coalesce((
                 select jsonb_agg(to_jsonb(sm) order by sm.created_at)
                   from public.support_messages sm where sm.ticket_id = tk.id), '[]'::jsonb))
               order by tk.last_message_at desc)
        from public.support_tickets tk where tk.project_id = p.id), '[]'::jsonb) end,
    'review', case when v_is_finance then null else (
      select to_jsonb(r) from public.satisfaction_reviews r where r.project_id = p.id) end,

    -- Enhanced replacements for the legacy core arrays (same visibility
    -- rules as the core RPC: progress unlock + delivery gating for files).
    'files', coalesce((
      select jsonb_agg(to_jsonb(f) order by f.created_at desc)
        from public.project_files f
       where f.project_id = p.id
         and f.unlock_at_progress <= v_progress
         and (f.delivery_only = false or v_delivery_ready)), '[]'::jsonb),
    'messages', coalesce((
      select jsonb_agg(to_jsonb(m) order by m.created_at)
        from public.project_messages m where m.project_id = p.id), '[]'::jsonb),
    'invoices', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', i.id, 'number', i.number, 'client_name', i.client_name,
               'items', i.items, 'amount', i.amount, 'total_amount', i.total_amount,
               'currency', i.currency, 'status', i.status,
               'issued_at', i.issued_at, 'due_at', i.due_at,
               'payment_link', coalesce(i.payment_link, ''),
               'paid_amount', coalesce((select sum(pay.amount) from public.payments pay
                                          where pay.invoice_id = i.id), 0),
               'remaining', greatest(i.total_amount - coalesce(
                 (select sum(pay.amount) from public.payments pay where pay.invoice_id = i.id), 0), 0)
             ) order by i.issued_at, i.created_at)
        from public.invoices i where i.project_id = p.id), '[]'::jsonb),

    'unread_counts', jsonb_build_object(
      'notifications', (select count(*) from public.client_notifications n
                         where n.project_id = p.id and n.audience = 'client' and n.read_at is null),
      'messages', (select count(*) from public.project_messages m
                    where m.project_id = p.id and m.author_role = 'admin'
                      and m.read_by_client_at is null),
      'support_messages', case when v_is_finance then 0 else
        (select count(*) from public.support_messages sm
          where sm.project_id = p.id and sm.author_role = 'admin' and sm.read_at is null) end,
      'approvals_pending', case when v_is_finance then 0 else
        (select count(*) from public.client_approvals a
          where a.project_id = p.id and a.status = 'pending') end,
      'tasks_pending', case when v_is_finance then 0 else
        (select count(*) from public.client_tasks t
          where t.project_id = p.id and t.status in ('pending', 'redo')) end
    )
  ) into v_workspace
  from public.projects p
  where p.id = v_project_id;

  if v_workspace is null then
    return null;
  end if;

  return v_core || v_workspace || jsonb_build_object('workspace', v_workspace);
end;
$$;
revoke all on function public.get_client_workspace(text, text) from public;
grant execute on function public.get_client_workspace(text, text) to anon, authenticated;

-- ---------- 9) client_workspace_action(token, pin, action, payload) ----------
-- Single write entry point for clients. Strict action allowlist, role and
-- status-transition checks, input validation, hourly rate limits, an audit
-- event for every successful action, and an admin notification where the
-- studio needs to react. Returns {"ok": true, "action": ..., "item": {...}}
-- (plus "updated": n for bulk read markers), or
-- {"ok": false, "error": "<code>", "message": "..."} with code one of
-- invalid_token, pin_required (with locked_until), unsupported_action,
-- forbidden, validation_error, not_found, invalid_transition,
-- rate_limited, support_disabled.
--
-- Roles:
--   owner   every action
--   viewer  feedback_create/reply, change_create, support_create/message/
--           close, message_create, notification_read(s), messages_read,
--           download_audit  (no formal decisions)
--   finance payment_proof_create, notification_read(s), messages_read,
--           download_audit only
-- Owner-only: approval_decide, task_submit, change_decide, meeting_respond,
-- quote_decide, delivery_item_check, delivery_confirm, review_submit,
-- file_register.
create or replace function public.client_workspace_action(
  p_token text, p_pin text default '', p_action text default '', p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_token_id uuid;
  v_project_id uuid;
  v_role text;
  v_pin_hash text;
  v_locked_until timestamptz;
  v_expires timestamptz;
  v_action text := lower(trim(coalesce(p_action, '')));
  v_payload jsonb := coalesce(p_payload, '{}'::jsonb);
  v_id uuid;
  v_parent_id uuid;
  v_invoice_id uuid;
  v_installment_id uuid;
  v_ticket_id uuid;
  v_reply_id uuid;
  v_item jsonb;
  v_count integer;
  v_title text;
  v_body text;
  v_note text;
  v_decision text;
  v_status text;
  v_current text;
  v_priority text;
  v_category text;
  v_kind text;
  v_url text;
  v_name text;
  v_label text;
  v_path text;
  v_currency text;
  v_amount numeric;
  v_rating numeric;
  v_pin_x numeric;
  v_pin_y numeric;
  v_bool boolean;
  v_requires_file boolean;
  v_support_enabled boolean;
  v_valid_until date;
  v_entity_type text := '';
  v_entity_id uuid;
  v_notify boolean := false;
  v_notify_title text := '';
  v_notify_body text := '';
  v_err text;
  v_code text;
begin
  if v_action = 'confirm_delivery' then
    v_action := 'delivery_confirm';
  end if;
  if jsonb_typeof(v_payload) <> 'object' then
    return jsonb_build_object('ok', false, 'error', 'validation_error',
                              'message', 'payload must be a JSON object');
  end if;
  if v_action not in (
    'approval_decide', 'task_submit', 'feedback_create', 'feedback_reply',
    'change_create', 'change_decide', 'notification_read',
    'notifications_read_all', 'meeting_respond', 'quote_decide',
    'payment_proof_create', 'delivery_item_check', 'delivery_confirm',
    'support_create', 'support_message', 'support_close', 'review_submit',
    'file_register', 'download_audit', 'messages_read', 'message_create'
  ) then
    return jsonb_build_object('ok', false, 'error', 'unsupported_action',
                              'message', 'Unknown action: ' || v_action);
  end if;
  if p_token is null or length(p_token) < 20 then
    return jsonb_build_object('ok', false, 'error', 'invalid_token',
                              'message', 'Invalid or expired link');
  end if;
  v_hash := encode(digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');

  select pt.pin_hash, pt.pin_locked_until, pt.expires_at
    into v_pin_hash, v_locked_until, v_expires
    from public.portal_tokens pt
   where pt.token_hash = v_hash and pt.revoked_at is null;
  if not found or (v_expires is not null and v_expires < now()) then
    return jsonb_build_object('ok', false, 'error', 'invalid_token',
                              'message', 'Invalid or expired link');
  end if;
  if v_pin_hash is not null then
    if v_locked_until is not null and v_locked_until > now() then
      return jsonb_build_object('ok', false, 'error', 'pin_required',
                                'message', 'PIN entry is temporarily locked',
                                'locked_until', v_locked_until);
    end if;
    if coalesce(p_pin, '') = '' then
      return jsonb_build_object('ok', false, 'error', 'pin_required',
                                'message', 'A PIN is required', 'locked_until', null);
    end if;
  end if;

  select va.token_id, va.project_id, va.role
    into v_token_id, v_project_id, v_role
    from public.validate_portal_access(p_token, coalesce(p_pin, '')) va;
  if not found then
    select pt.pin_hash, pt.pin_locked_until into v_pin_hash, v_locked_until
      from public.portal_tokens pt
     where pt.token_hash = v_hash and pt.revoked_at is null;
    if found and v_pin_hash is not null then
      return jsonb_build_object('ok', false, 'error', 'pin_required',
                                'message', 'Incorrect PIN',
                                'locked_until', case when v_locked_until is not null
                                                          and v_locked_until > now()
                                                     then v_locked_until else null end);
    end if;
    return jsonb_build_object('ok', false, 'error', 'invalid_token',
                              'message', 'Invalid or expired link');
  end if;
  v_role := coalesce(v_role, 'owner');

  if v_role = 'finance' and v_action not in (
       'payment_proof_create', 'notification_read', 'notifications_read_all',
       'messages_read', 'download_audit') then
    return jsonb_build_object('ok', false, 'error', 'forbidden',
                              'message', 'This link role cannot perform that action');
  end if;
  if v_role = 'viewer' and v_action in (
       'approval_decide', 'task_submit', 'change_decide', 'meeting_respond',
       'quote_decide', 'delivery_item_check', 'delivery_confirm',
       'review_submit', 'file_register') then
    return jsonb_build_object('ok', false, 'error', 'forbidden',
                              'message', 'This link role cannot perform that action');
  end if;

  begin
    if v_action = 'approval_decide' then
      v_id := public.cw_payload_uuid(v_payload, array['id', 'approval_id']);
      if v_id is null then perform public.cw_fail('validation_error', 'id is required'); end if;
      v_decision := lower(public.cw_text(v_payload, 'decision', 40, true));
      v_decision := case v_decision
        when 'approve' then 'approved' when 'approved' then 'approved'
        when 'request_changes' then 'changes_requested'
        when 'changes_requested' then 'changes_requested'
        else '' end;
      if v_decision = '' then
        perform public.cw_fail('validation_error', 'decision must be approved or changes_requested');
      end if;
      v_note := public.cw_text(v_payload, 'note', 2000);
      if v_note = '' then v_note := public.cw_text(v_payload, 'decision_note', 2000); end if;
      v_name := public.cw_text(v_payload, 'decided_by_name', 200);
      select a.status, a.title into v_current, v_title
        from public.client_approvals a where a.id = v_id and a.project_id = v_project_id;
      if not found then perform public.cw_fail('not_found', 'Approval not found'); end if;
      if v_current <> 'pending' then
        perform public.cw_fail('invalid_transition', 'Approval is no longer pending');
      end if;
      with upd as (
        update public.client_approvals
           set status = v_decision, decision_note = v_note,
               decided_by_name = v_name, decided_at = now()
         where id = v_id and project_id = v_project_id and status = 'pending'
        returning *)
      select to_jsonb(upd) into v_item from upd;
      v_entity_type := 'client_approval'; v_entity_id := v_id; v_notify := true;
      v_notify_title := 'Client decision on approval: ' || coalesce(nullif(v_title, ''), 'Approval');
      v_notify_body := 'Decision: ' || v_decision || case when v_note <> '' then ' — ' || v_note else '' end;

    elsif v_action = 'task_submit' then
      v_id := public.cw_payload_uuid(v_payload, array['id', 'task_id']);
      if v_id is null then perform public.cw_fail('validation_error', 'id is required'); end if;
      v_body := public.cw_text(v_payload, 'submission_text', 5000);
      v_url := public.cw_url(public.cw_text(v_payload, 'submission_url', 2048),
                             v_project_id, false, 'submission_url');
      v_name := public.cw_text(v_payload, 'submission_file_name', 300);
      if v_name = '' then v_name := public.cw_text(v_payload, 'file_name', 300); end if;
      perform public.cw_validate_file_meta(v_payload);
      select t.status, t.title, t.requires_file into v_current, v_title, v_requires_file
        from public.client_tasks t where t.id = v_id and t.project_id = v_project_id;
      if not found then perform public.cw_fail('not_found', 'Task not found'); end if;
      if v_current not in ('pending', 'redo') then
        perform public.cw_fail('invalid_transition', 'Task cannot be submitted in its current status');
      end if;
      if v_body = '' and v_url = '' and v_name = '' then
        perform public.cw_fail('validation_error', 'Provide submission text, a URL, or a file');
      end if;
      if v_requires_file and v_url = '' and v_name = '' then
        perform public.cw_fail('validation_error', 'This task requires a file submission');
      end if;
      with upd as (
        update public.client_tasks
           set status = 'submitted', submission_text = v_body,
               submission_url = v_url, submission_file_name = v_name,
               submitted_at = now()
         where id = v_id and project_id = v_project_id and status in ('pending', 'redo')
        returning *)
      select to_jsonb(upd) into v_item from upd;
      v_entity_type := 'client_task'; v_entity_id := v_id; v_notify := true;
      v_notify_title := 'Client submitted task: ' || coalesce(nullif(v_title, ''), 'Task');
      v_notify_body := left(v_body, 500);

    elsif v_action in ('feedback_create', 'feedback_reply') then
      perform public.cw_rate_limit(v_project_id, 'feedback');
      v_body := public.cw_text(v_payload, 'body', 3000, true);
      v_parent_id := public.cw_payload_uuid(v_payload, array['parent_id']);
      if v_action = 'feedback_reply' and v_parent_id is null then
        perform public.cw_fail('validation_error', 'parent_id is required');
      end if;
      if v_parent_id is not null and not exists (
           select 1 from public.feedback_comments f
            where f.id = v_parent_id and f.project_id = v_project_id) then
        perform public.cw_fail('not_found', 'Parent feedback comment not found');
      end if;
      v_url := public.cw_url(public.cw_text(v_payload, 'image_url', 2048),
                             v_project_id, false, 'image_url');
      v_pin_x := public.cw_numeric(v_payload, 'pin_x');
      v_pin_y := public.cw_numeric(v_payload, 'pin_y');
      if (v_pin_x is not null and v_pin_x not between 0 and 100)
         or (v_pin_y is not null and v_pin_y not between 0 and 100) then
        perform public.cw_fail('validation_error', 'pin_x and pin_y must be between 0 and 100');
      end if;
      with ins as (
        insert into public.feedback_comments
          (project_id, parent_id, preview_version, screen_label, image_url,
           pin_x, pin_y, author_role, body, status)
        values (v_project_id, v_parent_id,
                public.cw_text(v_payload, 'preview_version', 100),
                public.cw_text(v_payload, 'screen_label', 200),
                v_url, v_pin_x, v_pin_y, 'client', v_body, 'new')
        returning *)
      select to_jsonb(ins) into v_item from ins;
      v_entity_type := 'feedback_comment'; v_entity_id := (v_item ->> 'id')::uuid; v_notify := true;
      v_notify_title := case when v_action = 'feedback_reply'
                             then 'Client replied to feedback' else 'New client feedback' end;
      v_notify_body := left(v_body, 500);

    elsif v_action = 'change_create' then
      perform public.cw_rate_limit(v_project_id, 'change_request');
      v_title := public.cw_text(v_payload, 'title', 200, true);
      v_body := public.cw_text(v_payload, 'description', 5000, true);
      v_priority := lower(public.cw_text(v_payload, 'priority', 20, false, 'normal'));
      if v_priority not in ('low', 'normal', 'high', 'urgent') then
        perform public.cw_fail('validation_error', 'priority must be low, normal, high or urgent');
      end if;
      v_url := public.cw_url(public.cw_text(v_payload, 'attachment_url', 2048),
                             v_project_id, false, 'attachment_url');
      v_name := public.cw_text(v_payload, 'attachment_name', 300);
      perform public.cw_validate_file_meta(v_payload);
      with ins as (
        insert into public.change_requests
          (project_id, title, description, priority, status, attachment_url, attachment_name)
        values (v_project_id, v_title, v_body, v_priority, 'submitted', v_url, v_name)
        returning *)
      select to_jsonb(ins) into v_item from ins;
      v_entity_type := 'change_request'; v_entity_id := (v_item ->> 'id')::uuid; v_notify := true;
      v_notify_title := 'New change request: ' || v_title;
      v_notify_body := left(v_body, 500);

    elsif v_action = 'change_decide' then
      v_id := public.cw_payload_uuid(v_payload, array['id', 'change_request_id']);
      if v_id is null then perform public.cw_fail('validation_error', 'id is required'); end if;
      v_decision := lower(public.cw_text(v_payload, 'decision', 40, true));
      v_decision := case v_decision
        when 'accept' then 'accepted' when 'accepted' then 'accepted'
        when 'reject' then 'rejected' when 'rejected' then 'rejected'
        else '' end;
      if v_decision = '' then
        perform public.cw_fail('validation_error', 'decision must be accepted or rejected');
      end if;
      v_note := public.cw_text(v_payload, 'note', 2000);
      if v_note = '' then v_note := public.cw_text(v_payload, 'decision_note', 2000); end if;
      select c.status, c.title into v_current, v_title
        from public.change_requests c where c.id = v_id and c.project_id = v_project_id;
      if not found then perform public.cw_fail('not_found', 'Change request not found'); end if;
      if v_current <> 'quoted' then
        perform public.cw_fail('invalid_transition', 'Only a quoted change request can be decided');
      end if;
      with upd as (
        update public.change_requests
           set status = v_decision, decision_note = v_note, decided_at = now()
         where id = v_id and project_id = v_project_id and status = 'quoted'
        returning *)
      select to_jsonb(upd) into v_item from upd;
      v_entity_type := 'change_request'; v_entity_id := v_id; v_notify := true;
      v_notify_title := 'Client ' || v_decision || ' change quote: ' || coalesce(nullif(v_title, ''), 'Change request');
      v_notify_body := v_note;

    elsif v_action = 'notification_read' then
      v_id := public.cw_payload_uuid(v_payload, array['id', 'notification_id']);
      if v_id is null then perform public.cw_fail('validation_error', 'id is required'); end if;
      with upd as (
        update public.client_notifications
           set read_at = coalesce(read_at, now())
         where id = v_id and project_id = v_project_id and audience = 'client'
        returning *)
      select to_jsonb(upd) into v_item from upd;
      if v_item is null then perform public.cw_fail('not_found', 'Notification not found'); end if;
      v_entity_type := 'client_notification'; v_entity_id := v_id;

    elsif v_action = 'notifications_read_all' then
      update public.client_notifications
         set read_at = now()
       where project_id = v_project_id and audience = 'client' and read_at is null;
      get diagnostics v_count = row_count;
      v_item := jsonb_build_object('updated', v_count);
      v_entity_type := 'client_notification';

    elsif v_action = 'meeting_respond' then
      v_id := public.cw_payload_uuid(v_payload, array['id', 'meeting_id']);
      if v_id is null then perform public.cw_fail('validation_error', 'id is required'); end if;
      v_decision := lower(public.cw_text(v_payload, 'response', 40));
      if v_decision = '' then v_decision := lower(public.cw_text(v_payload, 'status', 40, true)); end if;
      v_decision := case v_decision
        when 'confirm' then 'confirmed' when 'confirmed' then 'confirmed'
        when 'reschedule' then 'reschedule_requested'
        when 'reschedule_requested' then 'reschedule_requested'
        when 'cancel' then 'cancelled' when 'cancelled' then 'cancelled'
        else '' end;
      if v_decision = '' then
        perform public.cw_fail('validation_error', 'response must be confirmed, reschedule_requested or cancelled');
      end if;
      v_note := public.cw_text(v_payload, 'client_note', 2000);
      if v_note = '' then v_note := public.cw_text(v_payload, 'note', 2000); end if;
      if v_decision = 'reschedule_requested' and v_note = '' then
        perform public.cw_fail('validation_error', 'client_note is required when requesting a reschedule');
      end if;
      select m.status, m.title into v_current, v_title
        from public.meetings m where m.id = v_id and m.project_id = v_project_id;
      if not found then perform public.cw_fail('not_found', 'Meeting not found'); end if;
      if v_current not in ('proposed', 'confirmed')
         or (v_current = 'confirmed' and v_decision = 'confirmed') then
        perform public.cw_fail('invalid_transition', 'Meeting cannot be answered in its current status');
      end if;
      with upd as (
        update public.meetings
           set status = v_decision, client_note = v_note, responded_at = now()
         where id = v_id and project_id = v_project_id and status = v_current
        returning *)
      select to_jsonb(upd) into v_item from upd;
      v_entity_type := 'meeting'; v_entity_id := v_id; v_notify := true;
      v_notify_title := 'Client meeting response (' || v_decision || '): ' || coalesce(nullif(v_title, ''), 'Meeting');
      v_notify_body := v_note;

    elsif v_action = 'quote_decide' then
      v_id := public.cw_payload_uuid(v_payload, array['id', 'quote_id']);
      if v_id is null then perform public.cw_fail('validation_error', 'id is required'); end if;
      v_decision := lower(public.cw_text(v_payload, 'decision', 40, true));
      v_decision := case v_decision
        when 'accept' then 'accepted' when 'accepted' then 'accepted'
        when 'reject' then 'rejected' when 'rejected' then 'rejected'
        else '' end;
      if v_decision = '' then
        perform public.cw_fail('validation_error', 'decision must be accepted or rejected');
      end if;
      v_name := public.cw_text(v_payload, 'accepted_name', 200);
      if v_decision = 'accepted' and v_name = '' then
        perform public.cw_fail('validation_error', 'accepted_name is required to accept a quote');
      end if;
      v_note := public.cw_text(v_payload, 'note', 2000);
      if v_note = '' then v_note := public.cw_text(v_payload, 'decision_note', 2000); end if;
      select q.status, q.title, q.valid_until into v_current, v_title, v_valid_until
        from public.quotes q where q.id = v_id and q.project_id = v_project_id;
      if not found then perform public.cw_fail('not_found', 'Quote not found'); end if;
      if v_current <> 'sent' then
        perform public.cw_fail('invalid_transition', 'Only a sent quote can be decided');
      end if;
      if v_valid_until is not null and v_valid_until < current_date then
        perform public.cw_fail('invalid_transition', 'This quote has expired');
      end if;
      with upd as (
        update public.quotes
           set status = v_decision, accepted_name = v_name,
               decision_note = v_note, decided_at = now()
         where id = v_id and project_id = v_project_id and status = 'sent'
        returning *)
      select to_jsonb(upd) into v_item from upd;
      v_entity_type := 'quote'; v_entity_id := v_id; v_notify := true;
      v_notify_title := 'Client ' || v_decision || ' quote: ' || coalesce(nullif(v_title, ''), 'Quote');
      v_notify_body := v_note;

    elsif v_action = 'payment_proof_create' then
      perform public.cw_rate_limit(v_project_id, 'payment_proof');
      v_invoice_id := public.cw_payload_uuid(v_payload, array['invoice_id']);
      v_installment_id := public.cw_payload_uuid(v_payload, array['installment_id']);
      if v_invoice_id is not null and not exists (
           select 1 from public.invoices i
            where i.id = v_invoice_id and i.project_id = v_project_id) then
        perform public.cw_fail('not_found', 'Invoice not found');
      end if;
      if v_installment_id is not null then
        select pi.invoice_id into v_id
          from public.payment_installments pi
         where pi.id = v_installment_id and pi.project_id = v_project_id;
        if not found then perform public.cw_fail('not_found', 'Installment not found'); end if;
        if v_invoice_id is not null and v_id is not null and v_id <> v_invoice_id then
          perform public.cw_fail('validation_error', 'installment_id does not belong to invoice_id');
        end if;
        v_invoice_id := coalesce(v_invoice_id, v_id);
      end if;
      v_amount := public.cw_numeric(v_payload, 'amount');
      if v_amount is null or v_amount <= 0 or v_amount > 10000000
         or v_amount <> round(v_amount, 2) then
        perform public.cw_fail('validation_error', 'amount must be a positive amount with at most 2 decimals');
      end if;
      v_currency := upper(public.cw_text(v_payload, 'currency', 3, false, 'DZD'));
      if v_currency !~ '^[A-Z]{3}$' then
        perform public.cw_fail('validation_error', 'currency must be a 3-letter code');
      end if;
      v_url := public.cw_url(public.cw_text(v_payload, 'file_url', 2048),
                             v_project_id, false, 'file_url');
      v_name := public.cw_text(v_payload, 'file_name', 300);
      v_title := public.cw_text(v_payload, 'reference', 200);
      if v_url = '' and v_title = '' then
        perform public.cw_fail('validation_error', 'Provide a proof file or a payment reference');
      end if;
      perform public.cw_validate_file_meta(v_payload);
      with ins as (
        insert into public.payment_proofs
          (project_id, invoice_id, installment_id, amount, currency,
           reference, note, file_url, file_name, status)
        values (v_project_id, v_invoice_id, v_installment_id, v_amount, v_currency,
                v_title, public.cw_text(v_payload, 'note', 2000), v_url, v_name, 'pending')
        returning *)
      select to_jsonb(ins) into v_item from ins;
      v_entity_type := 'payment_proof'; v_entity_id := (v_item ->> 'id')::uuid; v_notify := true;
      v_notify_title := 'New payment proof: ' || v_amount::text || ' ' || v_currency;
      v_notify_body := v_title;

    elsif v_action = 'delivery_item_check' then
      v_id := public.cw_payload_uuid(v_payload, array['id', 'delivery_item_id']);
      if v_id is null then perform public.cw_fail('validation_error', 'id is required'); end if;
      v_status := lower(public.cw_text(v_payload, 'status', 20));
      v_bool := public.cw_bool(v_payload, 'checked', null);
      if v_status = '' then
        if v_bool is null then
          perform public.cw_fail('validation_error', 'Provide status or checked');
        end if;
        v_status := case when v_bool then 'checked' else 'pending' end;
      end if;
      if v_status not in ('pending', 'checked', 'confirmed') then
        perform public.cw_fail('validation_error', 'status must be pending, checked or confirmed');
      end if;
      select d.status, d.title into v_current, v_title
        from public.delivery_items d where d.id = v_id and d.project_id = v_project_id;
      if not found then perform public.cw_fail('not_found', 'Delivery item not found'); end if;
      with upd as (
        update public.delivery_items
           set status = v_status,
               checked_at = case when v_status = 'pending' then null
                                 else coalesce(checked_at, now()) end,
               confirmed_at = case when v_status = 'confirmed' then coalesce(confirmed_at, now())
                                   when v_status in ('pending', 'checked') then null
                                   else confirmed_at end
         where id = v_id and project_id = v_project_id
        returning *)
      select to_jsonb(upd) into v_item from upd;
      v_entity_type := 'delivery_item'; v_entity_id := v_id;
      v_notify := (v_status = 'confirmed' and v_current <> 'confirmed');
      v_notify_title := 'Client confirmed delivery item: ' || coalesce(nullif(v_title, ''), 'Item');
      v_notify_body := '';

    elsif v_action = 'delivery_confirm' then
      select p.status, p.delivery_confirmed_at into v_current, v_locked_until
        from public.projects p where p.id = v_project_id;
      if not (v_current in ('delivered', 'completed')
              or exists (select 1 from public.projects p
                          where p.id = v_project_id and p.is_completed = true)) then
        perform public.cw_fail('invalid_transition', 'Project is not ready for delivery confirmation');
      end if;
      update public.projects
         set delivery_confirmed_at = coalesce(delivery_confirmed_at, now()),
             updated_at = now()
       where id = v_project_id
      returning delivery_confirmed_at into v_locked_until;
      v_item := jsonb_build_object('delivery_confirmed_at', v_locked_until);
      v_entity_type := 'project'; v_entity_id := v_project_id; v_notify := true;
      v_notify_title := 'Client confirmed project delivery';
      v_notify_body := '';

    elsif v_action = 'support_create' then
      perform public.cw_rate_limit(v_project_id, 'support_ticket');
      select coalesce(p.support_enabled, true) into v_support_enabled
        from public.projects p where p.id = v_project_id;
      if not v_support_enabled then
        perform public.cw_fail('support_disabled', 'Support is not enabled for this project');
      end if;
      v_title := public.cw_text(v_payload, 'subject', 200, true);
      v_body := public.cw_text(v_payload, 'body', 5000, true);
      v_category := lower(public.cw_text(v_payload, 'category', 50, false, 'general'));
      v_priority := lower(public.cw_text(v_payload, 'priority', 20, false, 'normal'));
      if v_priority not in ('low', 'normal', 'high', 'urgent') then
        perform public.cw_fail('validation_error', 'priority must be low, normal, high or urgent');
      end if;
      v_url := public.cw_url(public.cw_text(v_payload, 'attachment_url', 2048),
                             v_project_id, false, 'attachment_url');
      v_name := public.cw_text(v_payload, 'attachment_name', 300);
      perform public.cw_validate_file_meta(v_payload);
      with ins as (
        insert into public.support_tickets (project_id, subject, category, priority, status)
        values (v_project_id, v_title, v_category, v_priority, 'open')
        returning *)
      select to_jsonb(ins) into v_item from ins;
      v_ticket_id := (v_item ->> 'id')::uuid;
      with ins as (
        insert into public.support_messages
          (project_id, ticket_id, author_role, body, attachment_url, attachment_name)
        values (v_project_id, v_ticket_id, 'client', v_body, v_url, v_name)
        returning *)
      select v_item || jsonb_build_object('messages', jsonb_build_array(to_jsonb(ins)))
        into v_item from ins;
      v_entity_type := 'support_ticket'; v_entity_id := v_ticket_id; v_notify := true;
      v_notify_title := 'New support ticket: ' || v_title;
      v_notify_body := left(v_body, 500);

    elsif v_action = 'support_message' then
      perform public.cw_rate_limit(v_project_id, 'support_message');
      v_ticket_id := public.cw_payload_uuid(v_payload, array['ticket_id', 'id']);
      if v_ticket_id is null then perform public.cw_fail('validation_error', 'ticket_id is required'); end if;
      v_body := public.cw_text(v_payload, 'body', 5000);
      v_url := public.cw_url(public.cw_text(v_payload, 'attachment_url', 2048),
                             v_project_id, false, 'attachment_url');
      v_name := public.cw_text(v_payload, 'attachment_name', 300);
      if v_body = '' and v_url = '' then
        perform public.cw_fail('validation_error', 'Provide a message body or an attachment');
      end if;
      perform public.cw_validate_file_meta(v_payload);
      select tk.status, tk.subject into v_current, v_title
        from public.support_tickets tk
       where tk.id = v_ticket_id and tk.project_id = v_project_id;
      if not found then perform public.cw_fail('not_found', 'Support ticket not found'); end if;
      if v_current = 'closed' then
        perform public.cw_fail('invalid_transition', 'This support ticket is closed');
      end if;
      with ins as (
        insert into public.support_messages
          (project_id, ticket_id, author_role, body, attachment_url, attachment_name)
        values (v_project_id, v_ticket_id, 'client', v_body, v_url, v_name)
        returning *)
      select to_jsonb(ins) into v_item from ins;
      select tk.status into v_status from public.support_tickets tk where tk.id = v_ticket_id;
      v_item := v_item || jsonb_build_object('ticket_status', v_status);
      v_entity_type := 'support_ticket'; v_entity_id := v_ticket_id; v_notify := true;
      v_notify_title := 'Client replied on support ticket: ' || coalesce(nullif(v_title, ''), 'Ticket');
      v_notify_body := left(v_body, 500);

    elsif v_action = 'support_close' then
      v_ticket_id := public.cw_payload_uuid(v_payload, array['ticket_id', 'id']);
      if v_ticket_id is null then perform public.cw_fail('validation_error', 'ticket_id is required'); end if;
      select tk.status, tk.subject into v_current, v_title
        from public.support_tickets tk
       where tk.id = v_ticket_id and tk.project_id = v_project_id;
      if not found then perform public.cw_fail('not_found', 'Support ticket not found'); end if;
      with upd as (
        update public.support_tickets set status = 'closed'
         where id = v_ticket_id and project_id = v_project_id
        returning *)
      select to_jsonb(upd) into v_item from upd;
      v_entity_type := 'support_ticket'; v_entity_id := v_ticket_id;
      v_notify := (v_current <> 'closed');
      v_notify_title := 'Client closed support ticket: ' || coalesce(nullif(v_title, ''), 'Ticket');
      v_notify_body := '';

    elsif v_action = 'review_submit' then
      v_rating := public.cw_numeric(v_payload, 'rating');
      if v_rating is null or v_rating <> floor(v_rating) or v_rating not between 1 and 5 then
        perform public.cw_fail('validation_error', 'rating must be an integer between 1 and 5');
      end if;
      v_body := public.cw_text(v_payload, 'review_text', 3000);
      v_bool := public.cw_bool(v_payload, 'testimonial_consent', false);
      v_name := public.cw_text(v_payload, 'display_name', 200);
      if v_bool and v_name = '' then
        perform public.cw_fail('validation_error', 'display_name is required when testimonial_consent is true');
      end if;
      with ins as (
        insert into public.satisfaction_reviews
          (project_id, rating, review_text, testimonial_consent, display_name, status)
        values (v_project_id, v_rating::integer, v_body, v_bool, v_name, 'pending')
        on conflict (project_id) do update
          set rating = excluded.rating, review_text = excluded.review_text,
              testimonial_consent = excluded.testimonial_consent,
              display_name = excluded.display_name, status = 'pending',
              updated_at = now()
        returning *)
      select to_jsonb(ins) into v_item from ins;
      v_entity_type := 'satisfaction_review'; v_entity_id := (v_item ->> 'id')::uuid; v_notify := true;
      v_notify_title := 'Client submitted a satisfaction review (' || v_rating::integer::text || '/5)';
      v_notify_body := left(v_body, 500);

    elsif v_action = 'file_register' then
      perform public.cw_rate_limit(v_project_id, 'file_register');
      v_name := public.cw_text(v_payload, 'file_name', 300);
      if v_name = '' then v_name := public.cw_text(v_payload, 'name', 300); end if;
      v_label := public.cw_text(v_payload, 'label', 300);
      if v_label = '' then v_label := v_name; end if;
      if v_label = '' then perform public.cw_fail('validation_error', 'label or file_name is required'); end if;
      v_url := public.cw_url(public.cw_text(v_payload, 'file_url', 2048),
                             v_project_id, false, 'file_url');
      v_path := public.cw_url(public.cw_text(v_payload, 'storage_path', 2048),
                              v_project_id, false, 'storage_path');
      if v_path ~* '^https?://' then
        perform public.cw_fail('validation_error', 'storage_path must be a storage path, not a URL');
      end if;
      if v_url = '' and v_path = '' then
        perform public.cw_fail('validation_error', 'Provide file_url or storage_path');
      end if;
      v_category := lower(public.cw_text(v_payload, 'category', 40, false, 'client_upload'));
      if v_category not in ('client_upload', 'payment_proof', 'support', 'contract', 'other') then
        perform public.cw_fail('validation_error', 'category is not allowed for client uploads');
      end if;
      perform public.cw_validate_file_meta(v_payload);
      with ins as (
        insert into public.project_files
          (project_id, label, category, file_url, unlock_at_progress, delivery_only,
           version, uploaded_by, storage_path, mime_type, file_size)
        values (v_project_id, v_label, v_category, v_url, 0, false,
                public.cw_text(v_payload, 'version', 50), 'client', v_path,
                public.cw_file_mime(v_payload), public.cw_file_size(v_payload))
        returning *)
      select to_jsonb(ins) into v_item from ins;
      v_entity_type := 'project_file'; v_entity_id := (v_item ->> 'id')::uuid; v_notify := true;
      v_notify_title := 'Client uploaded a file: ' || v_label;
      v_notify_body := v_category;

    elsif v_action = 'download_audit' then
      perform public.cw_rate_limit(v_project_id, 'download_audit');
      v_id := public.cw_payload_uuid(v_payload, array['file_id', 'id']);
      v_path := public.cw_url(public.cw_text(v_payload, 'storage_path', 2048),
                              v_project_id, false, 'storage_path');
      v_url := public.cw_url(public.cw_text(v_payload, 'file_url', 2048),
                             v_project_id, false, 'file_url');
      v_label := public.cw_text(v_payload, 'label', 300);
      if v_id is not null then
        select f.label, f.storage_path, f.file_url into v_title, v_name, v_note
          from public.project_files f where f.id = v_id and f.project_id = v_project_id;
        if not found then perform public.cw_fail('not_found', 'File not found'); end if;
        v_label := coalesce(nullif(v_label, ''), v_title);
        v_path := coalesce(nullif(v_path, ''), v_name);
        v_url := coalesce(nullif(v_url, ''), v_note);
      end if;
      if v_id is null and v_path = '' and v_url = '' and v_label = '' then
        perform public.cw_fail('validation_error', 'Provide file_id, storage_path, file_url or label');
      end if;
      v_item := jsonb_build_object('file_id', v_id, 'label', v_label,
                                   'storage_path', v_path, 'file_url', v_url);
      v_entity_type := 'project_file'; v_entity_id := v_id;

    elsif v_action = 'messages_read' then
      v_id := public.cw_payload_uuid(v_payload, array['message_id', 'id']);
      if v_id is not null and not exists (
           select 1 from public.project_messages m
            where m.id = v_id and m.project_id = v_project_id) then
        perform public.cw_fail('not_found', 'Message not found');
      end if;
      update public.project_messages
         set read_by_client_at = coalesce(read_by_client_at, now())
       where project_id = v_project_id and author_role = 'admin'
         and (v_id is null or id = v_id);
      get diagnostics v_count = row_count;
      v_item := jsonb_build_object('updated', v_count);
      v_entity_type := 'project_message'; v_entity_id := v_id;

    elsif v_action = 'message_create' then
      perform public.cw_rate_limit(v_project_id, 'message');
      v_body := public.cw_text(v_payload, 'body', 3000);
      v_kind := lower(public.cw_text(v_payload, 'kind', 40, false, 'message'));
      if v_kind not in ('message', 'feedback', 'change_request', 'bug_report',
                        'design_approval', 'reply') then
        perform public.cw_fail('validation_error', 'kind is not allowed');
      end if;
      v_url := public.cw_url(public.cw_text(v_payload, 'attachment_url', 2048),
                             v_project_id, false, 'attachment_url');
      v_name := public.cw_text(v_payload, 'attachment_name', 300);
      if v_body = '' and v_url = '' then
        perform public.cw_fail('validation_error', 'Provide a message body or an attachment');
      end if;
      perform public.cw_validate_file_meta(v_payload);
      v_reply_id := public.cw_payload_uuid(v_payload, array['reply_to_id']);
      if v_kind = 'reply' and v_reply_id is null then
        perform public.cw_fail('validation_error', 'reply_to_id is required for replies');
      end if;
      if v_reply_id is not null and not exists (
           select 1 from public.project_messages m
            where m.id = v_reply_id and m.project_id = v_project_id) then
        perform public.cw_fail('not_found', 'Replied-to message not found');
      end if;
      with ins as (
        insert into public.project_messages
          (project_id, author_role, kind, body, attachment_url, attachment_name,
           attachment_size, attachment_type, reply_to_id)
        values (v_project_id, 'client', v_kind, v_body, v_url, v_name,
                public.cw_file_size(v_payload), public.cw_file_mime(v_payload), v_reply_id)
        returning *)
      select to_jsonb(ins) into v_item from ins;
      v_entity_type := 'project_message'; v_entity_id := (v_item ->> 'id')::uuid; v_notify := true;
      v_notify_title := 'New client message';
      v_notify_body := left(v_body, 500);
    end if;

    perform public.cw_audit(
      v_project_id, v_token_id, v_role, v_action, v_entity_type, v_entity_id,
      jsonb_build_object('action', v_action, 'role', v_role));
    if v_notify then
      perform public.cw_notify_admin(
        v_project_id, v_action, v_notify_title, v_notify_body, v_entity_type, v_entity_id);
    end if;

    return jsonb_build_object(
      'ok', true, 'action', v_action, 'item', v_item,
      'updated', v_count);
  exception
    when raise_exception then
      v_err := sqlerrm;
      if position(':' in v_err) > 0 then
        v_code := left(v_err, position(':' in v_err) - 1);
        return jsonb_build_object(
          'ok', false, 'error', v_code,
          'message', substring(v_err from position(':' in v_err) + 1));
      end if;
      return jsonb_build_object('ok', false, 'error', 'validation_error', 'message', v_err);
  end;
end;
$$;
revoke all on function public.client_workspace_action(text, text, text, jsonb) from public;
grant execute on function public.client_workspace_action(text, text, text, jsonb) to anon, authenticated;

-- ---------- 10) Legacy RPCs: PIN/role-aware replacements ----------
-- post_client_message: owner/viewer links WITHOUT a PIN keep working.
-- PIN-protected links and finance links must use client_workspace_action,
-- so knowing the link alone never bypasses the PIN or the role rules.
create or replace function public.post_client_message(p_token text, p_kind text, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_token_id uuid;
  v_project_id uuid;
  v_role text;
  v_kind text;
  v_body text;
  v_row public.project_messages;
begin
  if p_token is null or length(p_token) < 20 then
    return null;
  end if;
  select pt.id, pt.project_id, coalesce(pt.role, 'owner')
    into v_token_id, v_project_id, v_role
    from public.portal_tokens pt
   where pt.token_hash = encode(digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex')
     and pt.revoked_at is null
     and (pt.expires_at is null or pt.expires_at >= now())
     and pt.pin_hash is null
     and coalesce(pt.role, 'owner') in ('owner', 'viewer');
  if not found then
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
  if (select count(*) from public.project_messages m
       where m.project_id = v_project_id and m.author_role = 'client'
         and m.created_at > now() - interval '1 hour') >= 60 then
    return null;
  end if;

  insert into public.project_messages (project_id, author_role, kind, body)
  values (v_project_id, 'client', v_kind, v_body)
  returning * into v_row;

  perform public.cw_audit(v_project_id, v_token_id, v_role, 'message_create',
                          'project_message', v_row.id,
                          jsonb_build_object('via', 'post_client_message'));
  perform public.cw_notify_admin(v_project_id, 'message_create', 'New client message',
                                 left(v_body, 500), 'project_message', v_row.id);

  return jsonb_build_object(
    'id', v_row.id, 'author_role', v_row.author_role, 'kind', v_row.kind,
    'body', v_row.body, 'created_at', v_row.created_at);
end;
$$;
revoke all on function public.post_client_message(text, text, text) from public;
grant execute on function public.post_client_message(text, text, text) to anon, authenticated;

-- confirm_project_delivery: owner links WITHOUT a PIN keep working;
-- PIN-protected or non-owner links must use the delivery_confirm action.
create or replace function public.confirm_project_delivery(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_token_id uuid;
  v_project_id uuid;
  v_was_confirmed timestamptz;
begin
  if p_token is null or length(p_token) < 20 then
    return false;
  end if;
  select pt.id, pt.project_id into v_token_id, v_project_id
    from public.portal_tokens pt
   where pt.token_hash = encode(digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex')
     and pt.revoked_at is null
     and (pt.expires_at is null or pt.expires_at >= now())
     and pt.pin_hash is null
     and coalesce(pt.role, 'owner') = 'owner';
  if not found then
    return false;
  end if;

  select p.delivery_confirmed_at into v_was_confirmed
    from public.projects p where p.id = v_project_id;
  update public.projects
     set delivery_confirmed_at = coalesce(delivery_confirmed_at, now()),
         updated_at = now()
   where id = v_project_id
     and (is_completed = true or status in ('delivered', 'completed'));
  if not found then
    return false;
  end if;
  if v_was_confirmed is null then
    perform public.cw_audit(v_project_id, v_token_id, 'owner', 'delivery_confirm',
                            'project', v_project_id,
                            jsonb_build_object('via', 'confirm_project_delivery'));
    perform public.cw_notify_admin(v_project_id, 'delivery_confirm',
                                   'Client confirmed project delivery', '',
                                   'project', v_project_id);
  end if;
  return true;
end;
$$;
revoke all on function public.confirm_project_delivery(text) from public;
grant execute on function public.confirm_project_delivery(text) to anon, authenticated;

notify pgrst, 'reload schema';

commit;

-- ============================================
-- Simple Client Portal payload (same body as upgrade-simple-client-portal.sql)
-- ============================================
begin;

create extension if not exists "pgcrypto";

-- Preserve PIN/role behavior even if this file is run before the optional
-- comprehensive-workspace upgrade. Column/constraint names match that
-- upgrade, so running it afterwards remains idempotent.
alter table public.portal_tokens add column if not exists label text not null default '';
alter table public.portal_tokens add column if not exists role text not null default 'owner';
alter table public.portal_tokens add column if not exists pin_hash text;
alter table public.portal_tokens add column if not exists pin_failed_attempts integer not null default 0;
alter table public.portal_tokens add column if not exists pin_locked_until timestamptz;
alter table public.portal_tokens add column if not exists updated_at timestamptz not null default now();

update public.portal_tokens set role = 'owner'
 where role is null or role not in ('owner', 'viewer', 'finance');
update public.portal_tokens set label = '' where label is null;
update public.portal_tokens set pin_failed_attempts = 0
 where pin_failed_attempts is null or pin_failed_attempts < 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'portal_tokens_role_check') then
    alter table public.portal_tokens add constraint portal_tokens_role_check
      check (role in ('owner', 'viewer', 'finance'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'portal_tokens_pin_hash_check') then
    alter table public.portal_tokens add constraint portal_tokens_pin_hash_check
      check (pin_hash is null or pin_hash ~ '^[0-9a-f]{64}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'portal_tokens_pin_attempts_check') then
    alter table public.portal_tokens add constraint portal_tokens_pin_attempts_check
      check (pin_failed_attempts >= 0);
  end if;
end $$;

alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.portal_tokens enable row level security;
alter table public.project_updates enable row level security;
revoke all on public.invoices, public.payments, public.portal_tokens, public.project_updates
  from anon, public;

create or replace function public.get_client_portal(p_token text, p_pin text default '')
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_token_id uuid;
  v_project_id uuid;
  v_pin_hash text;
  v_attempts integer;
  v_locked_until timestamptz;
  v_expires timestamptz;
  v_result jsonb;
begin
  if p_token is null or length(p_token) < 20 or length(p_token) > 512 then
    return null;
  end if;
  v_hash := encode(digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');

  select pt.id, pt.project_id, pt.pin_hash, pt.pin_failed_attempts,
         pt.pin_locked_until, pt.expires_at
    into v_token_id, v_project_id, v_pin_hash, v_attempts,
         v_locked_until, v_expires
    from public.portal_tokens pt
   where pt.token_hash = v_hash
     and pt.revoked_at is null
   for update;

  if not found or (v_expires is not null and v_expires <= now()) then
    return null;
  end if;

  -- Preserve the existing PIN gate and lockout behavior. Owner, viewer, and
  -- finance links all receive only this same minimal payload.
  if v_pin_hash is not null then
    if v_locked_until is not null and v_locked_until > now() then
      return jsonb_build_object('pin_required', true, 'locked_until', v_locked_until);
    end if;
    if coalesce(p_pin, '') = '' then
      return jsonb_build_object('pin_required', true, 'locked_until', null);
    end if;
    if encode(digest(convert_to('red1-pin:' || p_pin, 'UTF8'), 'sha256'), 'hex') <> v_pin_hash then
      v_attempts := coalesce(v_attempts, 0) + 1;
      v_locked_until := case
        when v_attempts >= 5 then now() + interval '15 minutes'
        else v_locked_until
      end;
      update public.portal_tokens
         set pin_failed_attempts = v_attempts,
             pin_locked_until = v_locked_until
       where id = v_token_id;
      return jsonb_build_object(
        'pin_required', true,
        'locked_until', case
          when v_locked_until is not null and v_locked_until > now() then v_locked_until
          else null
        end
      );
    end if;
  end if;

  update public.portal_tokens
     set pin_failed_attempts = 0,
         pin_locked_until = null,
         last_accessed_at = now()
   where id = v_token_id;

  with project_row as (
    select p.*
      from public.projects p
     where p.id = v_project_id
  ), stage_source as (
    select case
      when jsonb_typeof(coalesce(p.milestones, '[]'::jsonb)) = 'array'
           and jsonb_array_length(coalesce(p.milestones, '[]'::jsonb)) > 0
        then p.milestones
      when jsonb_typeof(coalesce(p.timeline, '[]'::jsonb)) = 'array'
        then coalesce(p.timeline, '[]'::jsonb)
      else '[]'::jsonb
    end as stages
    from project_row p
  ), sanitized_stages as (
    select coalesce(jsonb_agg(stage order by ord), '[]'::jsonb) as stages
      from (
        select ord, jsonb_build_object(
          'title', case
            when jsonb_typeof(e) = 'string'
              then jsonb_build_object('ar', e #>> '{}', 'en', '', 'fr', '')
            when jsonb_typeof(e -> 'title') = 'object'
              then jsonb_build_object(
                'ar', coalesce(e -> 'title' ->> 'ar', ''),
                'en', coalesce(e -> 'title' ->> 'en', ''),
                'fr', coalesce(e -> 'title' ->> 'fr', ''))
            else jsonb_build_object('ar', coalesce(e ->> 'title', ''), 'en', '', 'fr', '')
          end,
          'status', case
            when lower(coalesce(e ->> 'status', e ->> 'state', '')) in ('done', 'completed', 'complete')
              or lower(coalesce(e ->> 'done', '')) = 'true' then 'done'
            when lower(coalesce(e ->> 'status', e ->> 'state', '')) in ('in_progress', 'in-progress', 'current', 'active', 'doing')
              then 'in_progress'
            else 'pending'
          end,
          'done', (
            lower(coalesce(e ->> 'status', e ->> 'state', '')) in ('done', 'completed', 'complete')
            or lower(coalesce(e ->> 'done', '')) = 'true'
          ),
          'due', case
            when coalesce(e ->> 'due', e ->> 'date', '') ~ '^\d{4}-\d{2}-\d{2}$'
              then coalesce(e ->> 'due', e ->> 'date')
            else null
          end
        ) as stage
        from stage_source ss
        cross join lateral jsonb_array_elements(ss.stages)
          with ordinality as t(e, ord)
        where ord <= 50
          and jsonb_typeof(e) in ('object', 'string')
      ) s
  ), visible_invoices as (
    select
      i.id,
      i.number,
      coalesce(i.client_name, '') as client_name,
      coalesce(x.items_json, '[]'::jsonb) as items,
      greatest(round(case
        when coalesce(i.total_amount, 0) <> 0 then i.total_amount
        when coalesce(x.items_total, 0) > 0 then x.items_total
        else coalesce(i.amount, 0)
      end, 2), 0) as total_amount,
      coalesce(nullif(i.currency, ''), nullif((select p.currency from project_row p), ''), 'DZD') as currency,
      i.issued_at,
      i.due_at,
      i.created_at,
      greatest(round(coalesce((
        select sum(pay.amount)
          from public.payments pay
         where pay.invoice_id = i.id
           and coalesce(nullif(pay.currency, ''), coalesce(nullif(i.currency, ''), 'DZD'))
               = coalesce(nullif(i.currency, ''), 'DZD')
      ), 0), 2), 0) as paid_raw
    from public.invoices i
    left join lateral (
      select sum(qty * unit_price) as items_total,
             jsonb_agg(jsonb_build_object(
               'description', descr,
               'qty', qty,
               'price', unit_price
             ) order by ord) as items_json
        from (
          select ord,
            case
              when jsonb_typeof(it -> 'description') = 'string' then it ->> 'description'
              when jsonb_typeof(it -> 'title') = 'string' then it ->> 'title'
              when jsonb_typeof(it -> 'name') = 'string' then it ->> 'name'
              else ''
            end as descr,
            case
              when coalesce(it ->> 'qty', it ->> 'quantity', '') ~ '^-?\d+(\.\d+)?$'
                   and (coalesce(it ->> 'qty', it ->> 'quantity'))::numeric > 0
                then (coalesce(it ->> 'qty', it ->> 'quantity'))::numeric
              else 1
            end as qty,
            case
              when coalesce(it ->> 'price', '') ~ '^-?\d+(\.\d+)?$'
                then greatest((it ->> 'price')::numeric, 0)
              when coalesce(it ->> 'unit_price', '') ~ '^-?\d+(\.\d+)?$'
                then greatest((it ->> 'unit_price')::numeric, 0)
              when coalesce(it ->> 'amount', '') ~ '^-?\d+(\.\d+)?$'
                then greatest((it ->> 'amount')::numeric, 0)
              else 0
            end as unit_price
          from jsonb_array_elements(
                 case when jsonb_typeof(i.items) = 'array' then i.items else '[]'::jsonb end
               ) with ordinality as t(it, ord)
          where ord <= 100
            and jsonb_typeof(it) = 'object'
        ) parsed
    ) x on true
    where i.project_id = v_project_id
      -- Draft/cancelled invoices are internal and are never client-visible.
      and lower(coalesce(i.status, 'draft')) not in ('draft', 'cancelled')
  ), invoice_rows as (
    select
      vi.*,
      least(vi.paid_raw, vi.total_amount) as paid_amount,
      greatest(vi.total_amount - vi.paid_raw, 0) as remaining,
      case
        when vi.total_amount > 0 and vi.paid_raw >= vi.total_amount - 0.005 then 'paid'
        when vi.due_at is not null and vi.due_at < current_date
             and vi.total_amount - vi.paid_raw > 0 then 'overdue'
        when vi.paid_raw > 0 then 'partially_paid'
        else 'unpaid'
      end as payment_status
    from visible_invoices vi
  ), summaries as (
    select
      ir.currency,
      sum(ir.total_amount) as total,
      sum(ir.paid_amount) as paid,
      sum(ir.remaining) as remaining,
      case
        when sum(ir.total_amount) > 0 and sum(ir.remaining) <= 0 then 'paid'
        when bool_or(ir.payment_status = 'overdue') then 'overdue'
        when sum(ir.paid_amount) > 0 then 'partially_paid'
        else 'unpaid'
      end as status
    from invoice_rows ir
    group by ir.currency
  )
  select jsonb_build_object(
    'pin_required', false,
    'project', jsonb_build_object(
      'title', jsonb_build_object(
        'ar', case when jsonb_typeof(p.title) = 'object' then coalesce(p.title ->> 'ar', '')
                   when jsonb_typeof(p.title) = 'string' then p.title #>> '{}' else '' end,
        'en', case when jsonb_typeof(p.title) = 'object' then coalesce(p.title ->> 'en', '') else '' end,
        'fr', case when jsonb_typeof(p.title) = 'object' then coalesce(p.title ->> 'fr', '') else '' end
      ),
      'short_description', jsonb_build_object(
        'ar', case when jsonb_typeof(p.short_description) = 'object' then coalesce(p.short_description ->> 'ar', '')
                   when jsonb_typeof(p.short_description) = 'string' then p.short_description #>> '{}' else '' end,
        'en', case when jsonb_typeof(p.short_description) = 'object' then coalesce(p.short_description ->> 'en', '') else '' end,
        'fr', case when jsonb_typeof(p.short_description) = 'object' then coalesce(p.short_description ->> 'fr', '') else '' end
      ),
      'status', coalesce(nullif(p.status, ''), 'inquiry'),
      'progress_percent', least(greatest(coalesce(p.progress_percent, 0), 0), 100),
      'deadline', p.deadline,
      'currency', coalesce(nullif(p.currency, ''), 'DZD'),
      'logo', coalesce(p.logo, '')
    ),
    'stages', (select stages from sanitized_stages),
    -- Latest published developer update only. The simple admin workflow saves
    -- unlock_at_progress = 0; no legacy progress gate hides the intended
    -- latest update. Future-dated updates are not published yet.
    'latest_update', (
      select jsonb_build_object(
        'title', coalesce(u.title, ''),
        'body', coalesce(u.body, ''),
        'image_url', coalesce(u.image_url, ''),
        'update_date', u.update_date,
        'created_at', u.created_at
      )
      from public.project_updates u
      where u.project_id = p.id
        and u.update_date <= current_date
      order by u.update_date desc, u.created_at desc
      limit 1
    ),
    'payment', jsonb_build_object(
      'methods', jsonb_build_array('ccp','baridimob','cash'),
      'ccp_number', case when coalesce(p.show_ccp_info,false) then coalesce((select nullif(trim(ccp_number),'') from public.payment_details where id=1),'') else '' end,
      'ccp_name', case when coalesce(p.show_ccp_info,false) then coalesce((select nullif(trim(holder_name),'') from public.payment_details where id=1),'') else '' end,
      'ccp_address', case when coalesce(p.show_ccp_info,false) then coalesce((select nullif(trim(ccp_address),'') from public.payment_details where id=1),'') else '' end,
      'rip', case when coalesce(p.show_rip_info,false) then coalesce((select nullif(trim(rip),'') from public.payment_details where id=1),'') else '' end,
      'rip_name', case when coalesce(p.show_rip_info,false) then coalesce((select nullif(trim(holder_name),'') from public.payment_details where id=1),'') else '' end
    ),
    'financials', jsonb_build_object(
      'currency', coalesce(nullif(p.currency, ''), 'DZD'),
      'summaries', coalesce((
        select jsonb_agg(jsonb_build_object(
          'currency', s.currency,
          'total', s.total,
          'paid', s.paid,
          'remaining', s.remaining,
          'status', s.status
        ) order by case when s.currency = coalesce(nullif(p.currency, ''), 'DZD') then 0 else 1 end, s.currency)
        from summaries s
      ), '[]'::jsonb),
      'invoices', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', ir.id,
          'number', ir.number,
          'client_name', ir.client_name,
          'items', ir.items,
          'total_amount', ir.total_amount,
          'paid_amount', ir.paid_amount,
          'remaining', ir.remaining,
          'currency', ir.currency,
          'status', ir.payment_status,
          'issued_at', ir.issued_at,
          'due_at', ir.due_at
        ) order by ir.issued_at desc nulls last, ir.created_at desc)
        from invoice_rows ir
      ), '[]'::jsonb)
    )
  ) into v_result
  from project_row p;

  return v_result;
end;
$$;

revoke all on function public.get_client_portal(text, text) from public;
grant execute on function public.get_client_portal(text, text) to anon, authenticated;

notify pgrst, 'reload schema';

commit;

-- ============================================
-- Security hardening 2 (2026-12-28): final overrides.
-- Mirrors supabase/upgrade-security-hardening-2.sql.
-- ============================================

-- 1) Retire legacy client-workspace entry points when they exist.
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.get_client_workspace(text,text)',
    'public.client_workspace_action(text,text,text,jsonb)',
    'public.get_client_project(text)',
    'public.post_client_message(text,text,text)',
    'public.confirm_project_delivery(text)'
  ] loop
    if to_regprocedure(fn) is not null then
      execute format('revoke execute on function %s from public, anon, authenticated', fn);
    end if;
  end loop;
end $$;

-- Keep only the minimal simple-portal RPC available to link holders.
do $$
begin
  if to_regprocedure('public.get_client_portal(text,text)') is not null then
    revoke all on function public.get_client_portal(text,text) from public;
    grant execute on function public.get_client_portal(text,text) to anon, authenticated;
  end if;
end $$;

-- 2) Public project rows are for anonymous visitors only. Authenticated
-- access is governed by the separate admin policy using is_admin().
drop policy if exists "Public read published projects" on public.projects;
create policy "Public read published projects"
  on public.projects
  for select
  to anon
  using (published = true and is_completed = true);

-- 3) Contact form: bound every public field and allow only known sources.
drop policy if exists "Public insert messages" on public.messages;
create policy "Public insert messages"
  on public.messages
  for insert
  to anon, authenticated
  with check (
    coalesce(is_read, false) = false
    and length(coalesce(name, '')) between 1 and 200
    and length(coalesce(email, '')) <= 320
    and length(coalesce(phone, '')) <= 40
    and length(coalesce(subject, '')) <= 200
    and length(coalesce(message, '')) between 1 and 5000
    and coalesce(source, 'contact') in ('contact', 'contact-page', 'assistant', 'website')
  );

-- Public submissions cannot forge their timestamp or read state.
create or replace function public.force_public_message_defaults()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'authenticated' then
    new.created_at := now();
    new.is_read := false;
    new.name := left(trim(coalesce(new.name, '')), 200);
    new.email := left(trim(coalesce(new.email, '')), 320);
    new.phone := left(trim(coalesce(new.phone, '')), 40);
    new.subject := left(trim(coalesce(new.subject, '')), 200);
    new.message := left(trim(coalesce(new.message, '')), 5000);
    if coalesce(new.source, 'contact') not in ('contact', 'contact-page', 'assistant', 'website') then
      new.source := 'contact';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.force_public_message_defaults() from public, anon, authenticated;

drop trigger if exists trg_force_public_message_defaults on public.messages;
create trigger trg_force_public_message_defaults
  before insert on public.messages
  for each row
  execute function public.force_public_message_defaults();

notify pgrst, 'reload schema';

