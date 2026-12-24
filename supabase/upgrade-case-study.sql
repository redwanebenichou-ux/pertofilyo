-- ============================================
-- UPGRADE: Optional Project Case Study fields
-- Run ONCE in Supabase SQL Editor (safe to re-run).
-- ============================================
-- Adds optional, empty-by-default fields used by the dynamic Case Study
-- template on project.html. Nothing is invented or backfilled; sections
-- remain hidden until the owner fills them in the admin dashboard.
-- Public read policy stays unchanged (published = true and is_completed = true).

alter table public.projects add column if not exists case_year integer;
alter table public.projects add column if not exists case_platform text check (case_platform in ('web','mobile','desktop','saas'));
alter table public.projects add column if not exists case_status text check (case_status in ('live','in_development','prototype'));
alter table public.projects add column if not exists challenge_points jsonb default '[]'::jsonb;
alter table public.projects add column if not exists solution_images jsonb default '[]'::jsonb;
alter table public.projects add column if not exists future_plans jsonb default '{}'::jsonb;

notify pgrst, 'reload schema';
