-- ============================================
-- UPGRADE: Simple Client Portal payload
-- Safe to re-run. Run after the tracking tables exist; in the full existing
-- database sequence it remains last, after upgrade-client-workspace.sql.
--
-- This does not create duplicate tables or delete/replace comprehensive
-- workspace data. It only adds get_client_portal(token, pin), a read-only RPC
-- for the simplified client page, and re-asserts anon revokes/RLS on the
-- finance/portal tables. The payload is intentionally limited to project
-- summary, sanitized stages, latest published update, and this project's
-- client-visible invoices/financial summary. It never returns internal
-- notes, messages, files, approvals, tasks, support, preview/delivery data,
-- other payment data, or any other client/project data. CCP/RIP numbers are returned only when the admin enabled them for this project.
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
      'logo', coalesce(nullif(p.logo,''), p.image_url, ''),
      'client_name', coalesce(p.client_name, ''),
      'company', coalesce(p.company, '')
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
