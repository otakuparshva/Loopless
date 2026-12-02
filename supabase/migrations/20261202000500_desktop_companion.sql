-- Phase 9: desktop companion and local Kiro jobs (decisions D-053 to D-057).
--
-- The companion runs on the user's own computer and connects OUTBOUND to Loopless with a
-- revocable device token. It opens no network port. Loopless stores only token hashes.
-- Kiro jobs are queued here, claimed by the user's own companion, approved again on the
-- computer, and run by the user's own Kiro CLI. Loopless never holds Kiro credentials.
--
-- All writes go through the trusted server (service role). Users can read their own rows.

create table public.companion_devices (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  kiro_status text not null default 'unknown'
    check (kiro_status in ('unknown', 'ready', 'not_installed', 'signed_out', 'error')),
  kiro_version text check (kiro_version is null or char_length(kiro_version) <= 60),
  companion_version text check (companion_version is null or char_length(companion_version) <= 30),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz,
  revoked_at timestamptz
);
create index companion_devices_user_idx on public.companion_devices (user_id) where revoked_at is null;

create table public.companion_pairings (
  code_hash text primary key check (code_hash ~ '^[0-9a-f]{64}$'),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index companion_pairings_user_idx on public.companion_pairings (user_id);

create table public.kiro_jobs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  device_id uuid references public.companion_devices (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  prompt text not null check (char_length(prompt) between 1 and 4000),
  file_ids uuid[] not null default '{}' check (cardinality(file_ids) <= 10),
  allow_edits boolean not null default false,
  status text not null default 'queued'
    check (status in ('queued', 'claimed', 'awaiting_consent', 'running', 'succeeded', 'failed', 'cancelled', 'declined')),
  cancel_requested boolean not null default false,
  output text not null default '' check (char_length(output) <= 200000),
  activity jsonb not null default '[]'::jsonb
    check (jsonb_typeof(activity) = 'array' and jsonb_array_length(activity) <= 400),
  error text check (error is null or char_length(error) <= 2000),
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  updated_at timestamptz not null default now()
);
create index kiro_jobs_user_created_idx on public.kiro_jobs (user_id, created_at desc);
create index kiro_jobs_queue_idx on public.kiro_jobs (user_id, created_at) where status = 'queued';

-- Row-level security: read own rows only; no direct writes from clients.
alter table public.companion_devices enable row level security;
alter table public.companion_pairings enable row level security;
alter table public.kiro_jobs enable row level security;

revoke all on table public.companion_devices, public.companion_pairings, public.kiro_jobs from anon, authenticated;

-- token_hash is deliberately not readable by users.
grant select (id, tenant_id, user_id, name, kiro_status, kiro_version, companion_version, created_at, last_seen_at, revoked_at)
  on table public.companion_devices to authenticated;
grant select on table public.kiro_jobs to authenticated;

create policy companion_devices_select_own on public.companion_devices
  for select to authenticated
  using (user_id = (select auth.uid()) and public.is_tenant_member(tenant_id));

create policy kiro_jobs_select_own on public.kiro_jobs
  for select to authenticated
  using (user_id = (select auth.uid()) and public.is_tenant_member(tenant_id));

-- ---------------------------------------------------------------------------- Pairing

-- Consume a pairing code and enrol a device in one transaction, so a code works once.
create or replace function public.pair_companion_device(
  p_code_hash text,
  p_token_hash text,
  p_name text,
  p_companion_version text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pairing public.companion_pairings;
  v_active integer;
  v_device_id uuid;
begin
  update public.companion_pairings
     set used_at = now()
   where code_hash = p_code_hash and used_at is null and expires_at > now()
  returning * into v_pairing;
  if not found then
    raise exception 'pairing code invalid or expired' using errcode = 'LP001';
  end if;

  select count(*) into v_active
    from public.companion_devices
   where user_id = v_pairing.user_id and revoked_at is null;
  if v_active >= 5 then
    raise exception 'too many devices' using errcode = 'LP002';
  end if;

  insert into public.companion_devices (tenant_id, user_id, name, token_hash, companion_version, last_seen_at)
  values (v_pairing.tenant_id, v_pairing.user_id, p_name, p_token_hash, p_companion_version, now())
  returning id into v_device_id;
  return v_device_id;
end;
$$;

-- ---------------------------------------------------------------------------- Jobs

-- Give the oldest queued job of the device's owner to this device. SKIP LOCKED stops two
-- computers of the same user from claiming the same job.
create or replace function public.claim_kiro_job(p_device_id uuid)
returns table (job_id uuid, job_title text, job_prompt text, job_file_ids uuid[], job_allow_edits boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_device public.companion_devices;
  v_job_id uuid;
begin
  select * into v_device from public.companion_devices where id = p_device_id and revoked_at is null;
  if not found then
    raise exception 'device not found' using errcode = 'LP003';
  end if;

  select q.id into v_job_id
    from public.kiro_jobs q
   where q.user_id = v_device.user_id
     and q.tenant_id = v_device.tenant_id
     and q.status = 'queued'
     and q.cancel_requested = false
   order by q.created_at
   limit 1
   for update skip locked;
  if v_job_id is null then
    return;
  end if;

  return query
  update public.kiro_jobs j
     set status = 'claimed', device_id = p_device_id, claimed_at = now(), updated_at = now()
   where j.id = v_job_id
  returning j.id, j.title, j.prompt, j.file_ids, j.allow_edits;
end;
$$;

-- Record progress from the companion that owns the job. Enforces the allowed status
-- transitions and returns whether the user asked to stop.
create or replace function public.report_kiro_job(
  p_job_id uuid,
  p_device_id uuid,
  p_status text,
  p_output text,
  p_activity jsonb,
  p_error text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.kiro_jobs;
  v_allowed text[];
begin
  select j.* into v_job
    from public.kiro_jobs j
    join public.companion_devices d on d.id = j.device_id
   where j.id = p_job_id and j.device_id = p_device_id and d.revoked_at is null
   for update of j;
  if not found then
    raise exception 'job not found' using errcode = 'LP004';
  end if;
  if v_job.status in ('succeeded', 'failed', 'cancelled', 'declined') then
    raise exception 'job already finished' using errcode = 'LP005';
  end if;

  if p_status is not null and p_status <> v_job.status then
    v_allowed := case v_job.status
      when 'claimed' then array['awaiting_consent', 'running', 'declined', 'failed', 'cancelled']
      when 'awaiting_consent' then array['running', 'declined', 'failed', 'cancelled']
      when 'running' then array['succeeded', 'failed', 'cancelled']
      else array[]::text[]
    end;
    if not (p_status = any (v_allowed)) then
      raise exception 'status change not allowed' using errcode = 'LP006';
    end if;
  end if;

  update public.kiro_jobs
     set status = coalesce(p_status, status),
         output = left(output || coalesce(p_output, ''), 200000),
         activity = case
           when p_activity is null or jsonb_typeof(p_activity) <> 'array' then activity
           when jsonb_array_length(activity) + jsonb_array_length(p_activity) > 400 then activity
           else activity || p_activity
         end,
         error = coalesce(left(p_error, 2000), error),
         started_at = case when p_status = 'running' and started_at is null then now() else started_at end,
         finished_at = case when p_status in ('succeeded', 'failed', 'cancelled', 'declined') then now() else finished_at end,
         updated_at = now()
   where id = p_job_id;

  update public.companion_devices set last_seen_at = now() where id = p_device_id;
  return v_job.cancel_requested;
end;
$$;

-- Stop a job for its owner. A job no computer has picked up, or whose computer stopped
-- responding, ends at once; otherwise the companion is asked to cancel Kiro.
create or replace function public.request_kiro_job_stop(p_job_id uuid, p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.kiro_jobs;
  v_last_seen timestamptz;
  v_revoked timestamptz;
begin
  select * into v_job from public.kiro_jobs where id = p_job_id and user_id = p_user_id for update;
  if not found then
    raise exception 'job not found' using errcode = 'LP004';
  end if;
  if v_job.status in ('succeeded', 'failed', 'cancelled', 'declined') then
    return v_job.status;
  end if;
  if v_job.status = 'queued' then
    update public.kiro_jobs set status = 'cancelled', cancel_requested = true, finished_at = now(), updated_at = now() where id = p_job_id;
    return 'cancelled';
  end if;

  select last_seen_at, revoked_at into v_last_seen, v_revoked from public.companion_devices where id = v_job.device_id;
  if v_revoked is not null or v_last_seen is null or v_last_seen < now() - interval '2 minutes' then
    update public.kiro_jobs
       set status = 'failed', cancel_requested = true, finished_at = now(), updated_at = now(),
           error = 'Your computer stopped responding, so Loopless ended this job.'
     where id = p_job_id;
    return 'failed';
  end if;

  update public.kiro_jobs set cancel_requested = true, updated_at = now() where id = p_job_id;
  return v_job.status;
end;
$$;

-- Server-only functions: Supabase grants EXECUTE to anon and authenticated by default.
revoke all on function public.pair_companion_device(text, text, text, text) from public, anon, authenticated;
revoke all on function public.claim_kiro_job(uuid) from public, anon, authenticated;
revoke all on function public.report_kiro_job(uuid, uuid, text, text, jsonb, text) from public, anon, authenticated;
revoke all on function public.request_kiro_job_stop(uuid, uuid) from public, anon, authenticated;
grant execute on function public.pair_companion_device(text, text, text, text) to service_role;
grant execute on function public.claim_kiro_job(uuid) to service_role;
grant execute on function public.report_kiro_job(uuid, uuid, text, text, jsonb, text) to service_role;
grant execute on function public.request_kiro_job_stop(uuid, uuid) to service_role;
