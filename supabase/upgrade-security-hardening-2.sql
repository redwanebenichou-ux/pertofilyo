-- ============================================
-- UPGRADE: Security hardening 2 (2026-12-28)
-- Run LAST, after upgrade-simple-client-portal.sql.
-- Safe to re-run. Does not delete tables or data.
--
-- Purpose:
-- 1. Retire the old comprehensive client-workspace RPCs. The simple
--    client page uses get_client_portal(text,text) only, so the broader
--    legacy payloads/actions are no longer reachable with a client link.
-- 2. Restrict the public projects policy to anon. The admin reads through
--    the is_admin() policy; a non-admin Auth account must not inherit the
--    public row policy while holding table-wide column privileges.
-- 3. Constrain public contact-form inserts and force server time/read state.
-- ============================================

begin;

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

commit;
