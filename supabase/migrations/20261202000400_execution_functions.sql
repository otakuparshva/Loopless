-- Atomic execution functions used by the orchestrator (agent.md section 6).
-- Each locks the task row, so a STOP and a finishing step can never interleave.
-- Server-only: callable by service_role, not by browser users.

-- Save a step outcome only if the task is still allowed to accept results.
-- Returns false when the task was stopped meanwhile: the late result is discarded.
create or replace function public.save_step_outcome(
  p_step_id uuid,
  p_status text,
  p_output jsonb,
  p_error text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task_id uuid;
  v_task_status text;
  v_cancel timestamptz;
begin
  if p_status not in ('succeeded', 'failed') then
    raise exception 'invalid step status %', p_status;
  end if;

  select s.task_id into v_task_id from public.task_steps s where s.id = p_step_id;
  if v_task_id is null then
    return false;
  end if;

  select t.status, t.cancel_requested_at into v_task_status, v_cancel
  from public.tasks t where t.id = v_task_id
  for update;

  if v_cancel is not null or v_task_status not in ('running', 'paused') then
    return false;
  end if;

  update public.task_steps
  set status = p_status, output = p_output, error = p_error, finished_at = now()
  where id = p_step_id and status = 'running';

  if not found then
    return false;
  end if;

  update public.tasks set updated_at = now(), state_version = state_version + 1 where id = v_task_id;
  return true;
end;
$$;

-- Request STOP. Returns the resulting task status.
--  * Tasks with no step in progress are cancelled immediately.
--  * Running tasks move to cancellation_requested; the orchestrator confirms once the
--    in-flight step ends. A step that has been running for more than p_stale_seconds is
--    treated as abandoned and the task is cancelled immediately.
create or replace function public.request_task_stop(p_task_id uuid, p_stale_seconds integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_active integer;
begin
  select t.status into v_status from public.tasks t where t.id = p_task_id for update;
  if v_status is null then
    return null;
  end if;
  if v_status not in ('awaiting_approval', 'queued', 'running', 'paused', 'cancellation_requested') then
    return v_status;
  end if;

  select count(*) into v_active
  from public.task_steps s
  where s.task_id = p_task_id
    and s.status = 'running'
    and s.started_at > now() - make_interval(secs => p_stale_seconds);

  if v_active = 0 then
    update public.task_steps set status = 'cancelled', finished_at = now()
    where task_id = p_task_id and status in ('pending', 'running');
    update public.approvals set status = 'expired'
    where task_id = p_task_id and status = 'pending';
    update public.tasks
    set status = 'cancelled', cancel_requested_at = coalesce(cancel_requested_at, now()),
        completed_at = now(), updated_at = now(), state_version = state_version + 1
    where id = p_task_id;
    return 'cancelled';
  end if;

  update public.tasks
  set status = 'cancellation_requested', cancel_requested_at = coalesce(cancel_requested_at, now()),
      updated_at = now(), state_version = state_version + 1
  where id = p_task_id;
  return 'cancellation_requested';
end;
$$;

-- Approve or reject a plan in one transaction, so a task can never be left with an answered
-- approval but an unchanged status. Returns 'approved', 'rejected', 'expired' or 'not_waiting'.
-- An expired approval cancels the task, because the plan was never approved.
create or replace function public.decide_plan(p_task_id uuid, p_user_id uuid, p_approve boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_approval uuid;
begin
  select t.status into v_status from public.tasks t where t.id = p_task_id for update;
  if v_status is null or v_status <> 'awaiting_approval' then
    return 'not_waiting';
  end if;

  select a.id into v_approval
  from public.approvals a
  where a.task_id = p_task_id and a.status = 'pending' and a.expires_at > now()
  for update;

  if v_approval is null then
    update public.approvals set status = 'expired' where task_id = p_task_id and status = 'pending';
    update public.task_steps set status = 'cancelled', finished_at = now() where task_id = p_task_id and status = 'pending';
    update public.tasks set status = 'cancelled', completed_at = now(), updated_at = now(), state_version = state_version + 1
    where id = p_task_id;
    return 'expired';
  end if;

  update public.approvals
  set status = case when p_approve then 'approved' else 'rejected' end, decided_by = p_user_id, decided_at = now()
  where id = v_approval;

  if p_approve then
    update public.tasks set status = 'queued', updated_at = now(), state_version = state_version + 1 where id = p_task_id;
    return 'approved';
  end if;

  update public.task_steps set status = 'cancelled', finished_at = now() where task_id = p_task_id and status = 'pending';
  update public.tasks set status = 'cancelled', completed_at = now(), updated_at = now(), state_version = state_version + 1
  where id = p_task_id;
  return 'rejected';
end;
$$;

revoke all on function public.decide_plan(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.decide_plan(uuid, uuid, boolean) to service_role;

-- Supabase grants EXECUTE on new public functions directly to anon and authenticated, so
-- revoking from PUBLIC alone is not enough. These functions do no tenant checks of their
-- own and must never be callable from the browser.
revoke all on function public.save_step_outcome(uuid, text, jsonb, text) from public, anon, authenticated;
revoke all on function public.request_task_stop(uuid, integer) from public, anon, authenticated;
grant execute on function public.save_step_outcome(uuid, text, jsonb, text) to service_role;
grant execute on function public.request_task_stop(uuid, integer) to service_role;
