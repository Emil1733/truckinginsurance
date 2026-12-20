-- Meta (Facebook/Instagram) conversion tracking foundation for the paid funnel.
-- Additive only: every new leads column is nullable or defaulted, so existing
-- insert paths keep working unchanged.

-- 1. Attribution + pipeline columns on leads.
alter table public.leads
  add column if not exists fbclid text,
  add column if not exists gbraid text,
  add column if not exists wbraid text,
  add column if not exists fbp text,
  add column if not exists fbc text,
  add column if not exists utm_term text,
  add column if not exists utm_content text,
  add column if not exists referrer text,
  add column if not exists landing_url text,
  add column if not exists is_test boolean not null default false,
  add column if not exists outcome text,
  add column if not exists outcome_updated_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'leads_outcome_check'
      and conrelid = 'public.leads'::regclass
  ) then
    alter table public.leads
      add constraint leads_outcome_check
      check (outcome is null or outcome in ('contacted', 'qualified', 'quoted', 'bound', 'lost', 'junk', 'rejected'));
  end if;
end $$;

-- 2. Meta Conversions API outbox. One row per lead per stage, retried until sent.
create table if not exists public.meta_conversion_events (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  event_name text not null check (event_name in ('Lead', 'QualifiedLead', 'PolicyBound')),
  event_id text not null,
  event_time bigint not null,
  event_source_url text,
  user_data jsonb not null default '{}'::jsonb,
  custom_data jsonb,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed')),
  attempts integer not null default 0,
  locked_at timestamptz,
  sent_at timestamptz,
  last_error text,
  response jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lead_id, event_name)
);

create index if not exists meta_conversion_events_pending_idx
  on public.meta_conversion_events (status, event_time);
create index if not exists meta_conversion_events_lead_idx
  on public.meta_conversion_events (lead_id);

grant select, insert, update on public.meta_conversion_events to anon;
grant all on public.meta_conversion_events to service_role;

alter table public.meta_conversion_events enable row level security;

-- Same write-key gate the leads table already uses: the header must carry the
-- lead-write secret whose SHA-256 matches the hash baked into the policy.
drop policy if exists meta_events_insert_with_key on public.meta_conversion_events;
create policy meta_events_insert_with_key
  on public.meta_conversion_events
  for insert
  to anon
  with check (
    (coalesce(current_setting('request.headers'::text, true)::json ->> 'x-lead-write-key', '') <> '')
    and encode(digest(current_setting('request.headers'::text, true)::json ->> 'x-lead-write-key', 'sha256'), 'hex')
      = 'f91281b30ebac6489ae4aa80365eb6a4585c03b49f1eb4673465fe2124f90cf4'
  );

drop policy if exists meta_events_select_with_key on public.meta_conversion_events;
create policy meta_events_select_with_key
  on public.meta_conversion_events
  for select
  to anon
  using (
    (coalesce(current_setting('request.headers'::text, true)::json ->> 'x-lead-write-key', '') <> '')
    and encode(digest(current_setting('request.headers'::text, true)::json ->> 'x-lead-write-key', 'sha256'), 'hex')
      = 'f91281b30ebac6489ae4aa80365eb6a4585c03b49f1eb4673465fe2124f90cf4'
  );

drop policy if exists meta_events_update_with_key on public.meta_conversion_events;
create policy meta_events_update_with_key
  on public.meta_conversion_events
  for update
  to anon
  using (
    (coalesce(current_setting('request.headers'::text, true)::json ->> 'x-lead-write-key', '') <> '')
    and encode(digest(current_setting('request.headers'::text, true)::json ->> 'x-lead-write-key', 'sha256'), 'hex')
      = 'f91281b30ebac6489ae4aa80365eb6a4585c03b49f1eb4673465fe2124f90cf4'
  )
  with check (
    (coalesce(current_setting('request.headers'::text, true)::json ->> 'x-lead-write-key', '') <> '')
    and encode(digest(current_setting('request.headers'::text, true)::json ->> 'x-lead-write-key', 'sha256'), 'hex')
      = 'f91281b30ebac6489ae4aa80365eb6a4585c03b49f1eb4673465fe2124f90cf4'
  );

-- 3. Outcome changes queue downstream Meta stages automatically. Only leads
-- that entered the outbox as real (non-test, non-duplicate) leads send stages.
create or replace function public.queue_meta_outcome_event()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_user_data jsonb;
  v_event text;
begin
  if new.outcome is not distinct from old.outcome then
    return new;
  end if;
  new.outcome_updated_at := now();
  if new.is_test or new.status = 'duplicate' or new.outcome not in ('qualified', 'bound') then
    return new;
  end if;

  select e.user_data into v_user_data
  from public.meta_conversion_events e
  where e.lead_id = new.id and e.event_name = 'Lead'
  limit 1;
  if v_user_data is null then
    return new;
  end if;

  if new.outcome = 'bound' then
    insert into public.meta_conversion_events
      (lead_id, event_name, event_id, event_time, event_source_url, user_data, status)
    values
      (new.id, 'QualifiedLead', new.id::text || ':QualifiedLead', extract(epoch from now())::bigint,
       coalesce(new.landing_url, 'https://www.truckcoverageexperts.com/price-check'), v_user_data, 'pending')
    on conflict (lead_id, event_name) do nothing;
  end if;

  v_event := case when new.outcome = 'bound' then 'PolicyBound' else 'QualifiedLead' end;
  insert into public.meta_conversion_events
    (lead_id, event_name, event_id, event_time, event_source_url, user_data, status)
  values
    (new.id, v_event, new.id::text || ':' || v_event, extract(epoch from now())::bigint,
     coalesce(new.landing_url, 'https://www.truckcoverageexperts.com/price-check'), v_user_data, 'pending')
  on conflict (lead_id, event_name) do nothing;

  return new;
end;
$$;

drop trigger if exists leads_meta_outcome_queue on public.leads;
create trigger leads_meta_outcome_queue
  before update of outcome on public.leads
  for each row
  execute function public.queue_meta_outcome_event();
