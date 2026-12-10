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
  logo_url text default 'assets/images/logo.webp',
  profile_image_url text default 'assets/images/profile.webp',
  city jsonb default '{"en":"Algeria","ar":"الجزائر"}'::jsonb,
  age text default '',
  last_update text default 'December 2026',
  whatsapp_message jsonb default '{}'::jsonb,
  behance text default '',
  figma text default '',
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
  desktop_image text default '',
  mobile_image text default '',
  business_type text default '',              -- personal | startup | client | founder
  gallery jsonb default '[]'::jsonb,          -- array of image URLs
  live_url text default '',
  github_url text default '',
  result jsonb default '{}'::jsonb,
  featured boolean default false,
  published boolean default true,
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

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
  tags jsonb default '[]'::jsonb,             -- array of skill tags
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
  image_left text default '',
  image_center text default '',
  image_right text default '',
  presentation text default 'mobile',         -- mobile | web
  role jsonb default '{}'::jsonb,
  target jsonb default '{}'::jsonb,
  behance_url text default '',
  figma_url text default '',
  linkedin_url text default '',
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
alter table public.projects add column if not exists type text default 'web';
-- Level 2+3 additions (safe to re-run)
alter table public.settings add column if not exists city jsonb default '{"en":"Algeria","ar":"الجزائر"}'::jsonb;
alter table public.settings add column if not exists age text default '';
alter table public.settings add column if not exists last_update text default 'December 2026';
alter table public.settings add column if not exists whatsapp_message jsonb default '{}'::jsonb;
alter table public.settings add column if not exists behance text default '';
alter table public.settings add column if not exists figma text default '';
alter table public.projects add column if not exists desktop_image text default '';
alter table public.projects add column if not exists mobile_image text default '';
alter table public.projects add column if not exists business_type text default '';
alter table public.experiences add column if not exists tags jsonb default '[]'::jsonb;
alter table public.designs add column if not exists image_left text default '';
alter table public.designs add column if not exists image_center text default '';
alter table public.designs add column if not exists image_right text default '';
alter table public.designs add column if not exists presentation text default 'mobile';
alter table public.designs add column if not exists role jsonb default '{}'::jsonb;
alter table public.designs add column if not exists target jsonb default '{}'::jsonb;
alter table public.designs add column if not exists behance_url text default '';
alter table public.designs add column if not exists figma_url text default '';
alter table public.designs add column if not exists linkedin_url text default '';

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
create policy "Public read published projects" on public.projects for select to anon, authenticated using (published = true);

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
-- OPTIONAL: seed example data (safe to skip)
-- You can manage everything from the admin panel instead.
-- ============================================
-- (No seed rows required; the site has local fallback data until you add real content.)



