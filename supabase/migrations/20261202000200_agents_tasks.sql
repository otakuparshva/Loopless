-- Phases 5 to 8: agent registry, workflows, tasks and execution records, approvals,
-- files, audit, usage, user memory and rate limiting.
--
-- Access model (architecture.md section 10, security.md section 4):
--  * Users may READ rows of tenants they belong to (RLS).
--  * Users may CREATE a small set of records directly (agents, workflows, memory items).
--  * State changes to tasks, steps, approvals, files, audit and usage are made only by the
--    server with the service role, after the server has authorised the request. Users have
--    no UPDATE or DELETE privilege on those tables, so they cannot forge a task result,
--    approve their own pending action through the API, or rewrite audit history.

-- ---------------------------------------------------------------------------
-- Agent registry
-- ---------------------------------------------------------------------------
create table public.agents (
  id uuid primary key default gen_random_uuid(),
  -- NULL tenant_id marks a prebuilt agent maintained by Loopless.
  tenant_id uuid references public.tenants (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  name text not null check (char_length(name) between 2 and 80),
  purpose text not null check (char_length(purpose) between 10 and 500),
  capability text not null,
  config jsonb not null default '{}'::jsonb,
  -- Canonical hash of (capability, config) used by the no-duplicate rule.
  fingerprint text not null,
  risk text not null default 'low' check (risk in ('low', 'medium', 'high')),
  status text not null default 'active' check (status in ('active', 'archived')),
  version integer not null default 1 check (version >= 1),
  -- Why a new agent was needed (agent.md section 3.1). Required for custom agents.
  gap_reason text check (gap_reason is null or char_length(gap_reason) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agents_custom_needs_reason check (tenant_id is null or gap_reason is not null)
);
create unique index agents_global_slug_uq on public.agents (slug) where tenant_id is null;
create unique index agents_tenant_slug_uq on public.agents (tenant_id, slug) where tenant_id is not null;
create unique index agents_tenant_fingerprint_uq
  on public.agents (coalesce(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid), fingerprint)
  where status = 'active';
create index agents_tenant_idx on public.agents (tenant_id);

create table public.workflows (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 2 and 80),
  description text check (description is null or char_length(description) <= 500),
  -- Ordered list of agent ids. Validated by the server on create.
  agent_ids uuid[] not null check (cardinality(agent_ids) between 1 and 10),
  created_at timestamptz not null default now()
);
create index workflows_tenant_idx on public.workflows (tenant_id);

-- ---------------------------------------------------------------------------
-- Files
-- ---------------------------------------------------------------------------
create table public.files (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  uploaded_by uuid references auth.users (id) on delete set null,
  storage_path text not null unique,
  original_name text not null check (char_length(original_name) between 1 and 255),
  kind text not null check (kind in ('csv', 'txt', 'md', 'json')),
  size_bytes integer not null check (size_bytes > 0),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index files_tenant_idx on public.files (tenant_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Tasks and execution
-- ---------------------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  request text not null check (char_length(request) between 1 and 4000),
  status text not null check (status in (
    'created', 'understanding', 'needs_clarification', 'planning', 'awaiting_approval',
    'queued', 'running', 'paused', 'cancellation_requested', 'cancelled',
    'completed', 'completed_with_warnings', 'failed')),
  state_version integer not null default 1,
  workflow_id uuid references public.workflows (id) on delete set null,
  plan jsonb not null default '{}'::jsonb,
  result jsonb,
  failure_reason text,
  step_budget integer not null default 10 check (step_budget between 1 and 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  cancel_requested_at timestamptz,
  completed_at timestamptz
);
create index tasks_tenant_created_idx on public.tasks (tenant_id, created_at desc);
create index tasks_active_idx on public.tasks (status)
  where status in ('queued', 'running', 'cancellation_requested');

create table public.task_files (
  task_id uuid not null references public.tasks (id) on delete cascade,
  file_id uuid not null references public.files (id) on delete restrict,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  position integer not null,
  primary key (task_id, file_id)
);

create table public.task_steps (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  position integer not null check (position >= 0),
  agent_id uuid not null references public.agents (id),
  agent_version integer not null,
  capability text not null,
  status text not null default 'pending'
    check (status in ('pending', 'running', 'succeeded', 'failed', 'cancelled', 'skipped')),
  attempt integer not null default 0,
  output jsonb,
  error text,
  started_at timestamptz,
  finished_at timestamptz,
  unique (task_id, position)
);
create index task_steps_task_idx on public.task_steps (task_id, position);

create table public.task_events (
  id bigint generated always as identity primary key,
  task_id uuid not null references public.tasks (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  kind text not null,
  message text not null check (char_length(message) <= 1000),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index task_events_task_idx on public.task_events (task_id, id);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  scope text not null check (scope in ('plan')),
  summary jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'expired')),
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);
create index approvals_task_idx on public.approvals (task_id);
create unique index approvals_one_pending_per_task on public.approvals (task_id) where status = 'pending';

-- ---------------------------------------------------------------------------
-- Audit, usage and user memory
-- ---------------------------------------------------------------------------
create table public.audit_events (
  id bigint generated always as identity primary key,
  tenant_id uuid references public.tenants (id) on delete set null,
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_tenant_idx on public.audit_events (tenant_id, created_at desc);

create table public.usage_ledger (
  id bigint generated always as identity primary key,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  task_id uuid references public.tasks (id) on delete set null,
  kind text not null check (kind in ('step', 'model_tokens')),
  units integer not null check (units >= 0),
  cost_micros bigint not null default 0 check (cost_micros >= 0),
  created_at timestamptz not null default now()
);
create index usage_ledger_tenant_idx on public.usage_ledger (tenant_id, created_at desc);

create table public.memory_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index memory_items_user_idx on public.memory_items (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Rate limiting (security.md section 7). Server-only.
-- ---------------------------------------------------------------------------
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null
);

create or replace function public.consume_rate_limit(p_key text, p_window_seconds integer, p_max integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update
    set count = case
          when r.window_start < now() - make_interval(secs => p_window_seconds) then 1
          else r.count + 1
        end,
        window_start = case
          when r.window_start < now() - make_interval(secs => p_window_seconds) then now()
          else r.window_start
        end
  returning count into v_count;
  return v_count <= p_max;
end;
$$;
-- Revoke from anon and authenticated explicitly: Supabase grants them EXECUTE by default.
revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

-- ---------------------------------------------------------------------------
-- Privileges and row-level security
-- ---------------------------------------------------------------------------
alter table public.agents enable row level security;
alter table public.workflows enable row level security;
alter table public.files enable row level security;
alter table public.tasks enable row level security;
alter table public.task_files enable row level security;
alter table public.task_steps enable row level security;
alter table public.task_events enable row level security;
alter table public.approvals enable row level security;
alter table public.audit_events enable row level security;
alter table public.usage_ledger enable row level security;
alter table public.memory_items enable row level security;
alter table public.rate_limits enable row level security;

revoke all on table
  public.agents, public.workflows, public.files, public.tasks, public.task_files,
  public.task_steps, public.task_events, public.approvals, public.audit_events,
  public.usage_ledger, public.memory_items, public.rate_limits
from anon, authenticated;

grant select on table
  public.agents, public.workflows, public.files, public.tasks, public.task_files,
  public.task_steps, public.task_events, public.approvals, public.audit_events,
  public.usage_ledger, public.memory_items
to authenticated;

grant insert on table public.workflows, public.memory_items to authenticated;
grant delete on table public.workflows, public.memory_items to authenticated;

create policy agents_select on public.agents for select to authenticated
  using (tenant_id is null or public.is_tenant_member(tenant_id));

create policy workflows_select on public.workflows for select to authenticated
  using (public.is_tenant_member(tenant_id));
create policy workflows_insert on public.workflows for insert to authenticated
  with check (public.is_tenant_member(tenant_id) and created_by = (select auth.uid()));
create policy workflows_delete on public.workflows for delete to authenticated
  using (public.is_tenant_member(tenant_id));

create policy files_select on public.files for select to authenticated
  using (public.is_tenant_member(tenant_id) and deleted_at is null);
create policy tasks_select on public.tasks for select to authenticated
  using (public.is_tenant_member(tenant_id));
create policy task_files_select on public.task_files for select to authenticated
  using (public.is_tenant_member(tenant_id));
create policy task_steps_select on public.task_steps for select to authenticated
  using (public.is_tenant_member(tenant_id));
create policy task_events_select on public.task_events for select to authenticated
  using (public.is_tenant_member(tenant_id));
create policy approvals_select on public.approvals for select to authenticated
  using (public.is_tenant_member(tenant_id));
create policy audit_events_select on public.audit_events for select to authenticated
  using (tenant_id is not null and public.is_tenant_member(tenant_id));
create policy usage_ledger_select on public.usage_ledger for select to authenticated
  using (public.is_tenant_member(tenant_id));

create policy memory_items_select on public.memory_items for select to authenticated
  using (user_id = (select auth.uid()));
create policy memory_items_insert on public.memory_items for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_tenant_member(tenant_id));
create policy memory_items_delete on public.memory_items for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Private file storage. Objects live under "<tenant_id>/<random id>".
-- Uploads and deletions go through the server, which validates the file first.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('user-files', 'user-files', false, 4194304)
on conflict (id) do nothing;

create policy user_files_read_own_tenant on storage.objects for select to authenticated
  using (
    bucket_id = 'user-files'
    and public.is_tenant_member(((storage.foldername(name))[1])::uuid)
  );
