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
create policy "Public insert messages" on public.messages for insert to anon, authenticated with check (true);

-- Admin (authenticated) FULL access
drop policy if exists "Admin manage settings" on public.settings;
create policy "Admin manage settings" on public.settings for all to authenticated using (true) with check (true);

drop policy if exists "Admin manage site_content" on public.site_content;
create policy "Admin manage site_content" on public.site_content for all to authenticated using (true) with check (true);

drop policy if exists "Admin manage projects" on public.projects;
create policy "Admin manage projects" on public.projects for all to authenticated using (true) with check (true);

drop policy if exists "Admin manage services" on public.services;
create policy "Admin manage services" on public.services for all to authenticated using (true) with check (true);

drop policy if exists "Admin manage technologies" on public.technologies;
create policy "Admin manage technologies" on public.technologies for all to authenticated using (true) with check (true);

drop policy if exists "Admin manage experiences" on public.experiences;
create policy "Admin manage experiences" on public.experiences for all to authenticated using (true) with check (true);

drop policy if exists "Admin manage designs" on public.designs;
create policy "Admin manage designs" on public.designs for all to authenticated using (true) with check (true);

drop policy if exists "Admin manage messages" on public.messages;
create policy "Admin manage messages" on public.messages for all to authenticated using (true) with check (true);

-- ---------- Storage bucket for images ----------
-- Creates a public bucket named "portfolio" for site/admin uploads.
insert into storage.buckets (id, name, public)
values ('portfolio', 'portfolio', true)
on conflict (id) do nothing;

-- Storage policies (public read, authenticated upload/update/delete)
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
create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when not exists (select 1 from public.admin_users) then auth.uid() is not null
    else exists (select 1 from public.admin_users where email = (auth.jwt() ->> 'email'))
  end;
$$;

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

-- Secure client-portal lookup: given a plaintext token, returns ONLY safe
-- fields for that one project + its invoice summaries. Never exposes
-- internal_notes, other projects, token hashes, or staff data.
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
  grant select on tables to anon;
notify pgrst, 'reload schema';

-- ============================================
-- OPTIONAL: seed example data (safe to skip)
-- You can manage everything from the admin panel instead.
-- ============================================
-- (No seed rows required; the site has local fallback data until you add real content.)



