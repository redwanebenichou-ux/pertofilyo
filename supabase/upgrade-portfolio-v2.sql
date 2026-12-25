-- ============================================
-- UPGRADE: Portfolio v2 — dynamic mockups & case-study builder
-- Run ONCE in Supabase SQL Editor (safe to re-run), BEFORE upgrade-tracking.sql.
-- Preserves all existing rows and RLS rules.
-- ============================================
-- Adds optional, empty-by-default columns used by the unified dynamic
-- project detail template and the admin project builder. Also extends the
-- column-level anon SELECT allowlist so the public site receives the new
-- fields while private client/financial columns stay unreachable.
-- ============================================

-- Case study fields (from upgrade-case-study.sql)
alter table public.projects add column if not exists case_year integer;
alter table public.projects add column if not exists case_platform text check (case_platform in ('web','mobile','desktop','saas'));
alter table public.projects add column if not exists case_status text check (case_status in ('live','in_development','prototype'));
alter table public.projects add column if not exists challenge_points jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists solution_images jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists future_plans jsonb not null default '{}'::jsonb;

-- Showcase / mockup fields (from upgrade-showcase.sql)
alter table public.projects add column if not exists showcase_screens jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists mockup_style text not null default 'auto';

-- Portfolio v2 fields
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

-- Keep the strict public read policy: published AND completed only.
drop policy if exists "Public read published projects" on public.projects;
create policy "Public read published projects" on public.projects
  for select to anon, authenticated
  using (published = true and is_completed = true);

-- Column-level anon allowlist: includes every public portfolio field
-- (including the new v2 columns) and excludes all client/finance/tracking data.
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

notify pgrst, 'reload schema';
