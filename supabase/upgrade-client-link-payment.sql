-- Red1 Studio: persistent admin-visible client link + CCP/RIP payment visibility.
-- Run after upgrade-simple-client-portal.sql; then re-run
-- upgrade-security-hardening-2.sql last. Safe to re-run.
begin;

-- Admin-only retrievable copy of newly generated client links. The hash
-- remains the lookup key; portal_tokens RLS restricts reads to admins.
alter table public.portal_tokens add column if not exists token_value text;

-- Per-project toggles: show CCP and/or BaridiMob RIP in the tracking link.
alter table public.projects add column if not exists logo text not null default '';
alter table public.projects add column if not exists show_ccp_info boolean not null default false;
alter table public.projects add column if not exists show_rip_info boolean not null default false;

-- Payment numbers live in an admin-only table (never in public settings).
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

alter table public.payment_details add column if not exists ccp_address text not null default '';

commit;
