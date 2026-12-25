-- Showcase mockup (loucif-style coverflow) optional fields
-- Safe to run multiple times.
alter table public.projects add column if not exists showcase_screens jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists mockup_style text not null default 'auto';
