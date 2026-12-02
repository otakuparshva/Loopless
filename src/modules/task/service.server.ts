import "server-only";

import { AppError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/guards.server";
import { logger } from "@/lib/logging.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { createUserClient } from "@/lib/supabase/server";
import type { CapabilityResult, FileKind, InputFile } from "@/modules/agent-registry/capabilities";
import { recordAudit } from "@/modules/audit/audit.server";
import type { AuthContext } from "@/modules/identity/auth.server";
import { advance, type AdvanceOutcome, type ExecutorDeps, type StepOutcome } from "@/modules/orchestration/executor";
import { buildPlan, type Plan, type PlanAgent, type PlanFile } from "@/modules/orchestration/plan";
import { canPause, canResume, canStop, isTaskStatus, type TaskStatus } from "./state-machine";

const MAX_STEPS = 10;
const MAX_FILES = 20;
const STALE_STEP_SECONDS = 120;

export type TaskRow = {
  id: string;
  tenant_id: string;
  title: string;
  request: string;
  status: TaskStatus;
  plan: Plan | Record<string, never>;
  failure_reason: string | null;
  step_budget: number;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  cancel_requested_at: string | null;
};

export type StepRow = {
  id: string;
  position: number;
  agent_id: string;
  capability: string;
  status: "pending" | "running" | "succeeded" | "failed" | "cancelled" | "skipped";
  output: CapabilityResult | null;
  error: string | null;
  started_at: string | null;
  finished_at: string | null;
};

export type EventRow = { id: number; kind: string; message: string; created_at: string };
export type ApprovalRow = { id: string; status: "pending" | "approved" | "rejected" | "expired"; expires_at: string };

const TASK_COLUMNS =
  "id, tenant_id, title, request, status, plan, failure_reason, step_budget, created_at, updated_at, completed_at, cancel_requested_at";

/** Load a task the user may see. Row-level security enforces tenant membership. */
export async function getTaskForUser(taskId: string): Promise<TaskRow> {
  const supabase = await createUserClient();
  const { data, error } = await supabase.from("tasks").select(TASK_COLUMNS).eq("id", taskId).maybeSingle();
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not load this task.");
  if (data === null) throw new AppError("NOT_FOUND", "That task was not found.");
  const row = data as TaskRow;
  if (!isTaskStatus(row.status)) throw new AppError("INTERNAL", "This task has an unknown status.");
  return row;
}

export async function getTaskDetail(taskId: string) {
  const task = await getTaskForUser(taskId);
  const supabase = await createUserClient();
  const [steps, events, approvals] = await Promise.all([
    supabase
      .from("task_steps")
      .select("id, position, agent_id, capability, status, output, error, started_at, finished_at")
      .eq("task_id", taskId)
      .order("position"),
    supabase.from("task_events").select("id, kind, message, created_at").eq("task_id", taskId).order("id"),
    supabase.from("approvals").select("id, status, expires_at").eq("task_id", taskId).order("created_at", { ascending: false }).limit(1),
  ]);
  return {
    task,
    steps: (steps.data ?? []) as StepRow[],
    events: (events.data ?? []) as EventRow[],
    approval: ((approvals.data ?? [])[0] ?? null) as ApprovalRow | null,
  };
}

export async function listTasks(limit = 50) {
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, status, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not load your tasks.");
  return (data ?? []) as Array<{ id: string; title: string; status: TaskStatus; created_at: string }>;
}

async function addEvent(taskId: string, tenantId: string, kind: string, message: string, data: Record<string, unknown> = {}) {
  const { error } = await createAdminClient().from("task_events").insert({ task_id: taskId, tenant_id: tenantId, kind, message: message.slice(0, 1000), data });
  if (error) logger.error("task event write failed", { taskId, kind, code: error.code });
}

export type CreateTaskInput = {
  title: string;
  request: string;
  agentIds: string[];
  fileIds: string[];
  workflowId: string | null;
};

/** Create a task with a reviewed plan. Nothing runs until the user approves it. */
export async function createTask(context: AuthContext, input: CreateTaskInput): Promise<string> {
  await enforceRateLimit(`task-create:${context.userId}`, 3600, 30);
  if (input.agentIds.length > MAX_STEPS) throw new AppError("BAD_REQUEST", `A task can have at most ${MAX_STEPS} steps.`);
  // A file can be attached once; the same agent may appear in several steps.
  input = { ...input, fileIds: [...new Set(input.fileIds)] };
  if (input.fileIds.length > MAX_FILES) throw new AppError("BAD_REQUEST", `Attach at most ${MAX_FILES} files to one task.`);
  const supabase = await createUserClient();

  if (input.workflowId !== null) {
    // The workflow must belong to the user's tenant: checked with the user's session.
    const { data: workflow, error: workflowError } = await supabase.from("workflows").select("id").eq("id", input.workflowId).maybeSingle();
    if (workflowError) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not load the workflow.");
    if (workflow === null) throw new AppError("BAD_REQUEST", "That workflow is not available.");
  }

  // Agents and files are read with the user's session, so only permitted records are visible.
  const { data: agentRows, error: agentError } = await supabase
    .from("agents")
    .select("id, name, capability, version, risk, config, status")
    .in("id", input.agentIds.length > 0 ? input.agentIds : ["00000000-0000-0000-0000-000000000000"]);
  if (agentError) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not load the agents.");
  const byId = new Map((agentRows ?? []).map((row) => [row.id as string, row]));
  const agents: PlanAgent[] = [];
  for (const id of input.agentIds) {
    const row = byId.get(id);
    if (row === undefined || row.status !== "active") throw new AppError("BAD_REQUEST", "One of the chosen agents is not available.");
    agents.push({
      id,
      name: row.name as string,
      capability: row.capability as string,
      version: row.version as number,
      risk: row.risk as PlanAgent["risk"],
      config: (row.config ?? {}) as Record<string, string>,
    });
  }

  let files: PlanFile[] = [];
  if (input.fileIds.length > 0) {
    const { data: fileRows, error: fileError } = await supabase
      .from("files")
      .select("id, original_name, kind")
      .in("id", input.fileIds);
    if (fileError) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not load the files.");
    const fileById = new Map((fileRows ?? []).map((row) => [row.id as string, row]));
    files = input.fileIds.map((id) => {
      const row = fileById.get(id);
      if (row === undefined) throw new AppError("BAD_REQUEST", "One of the chosen files is not available.");
      return { id, name: row.original_name as string, kind: row.kind as FileKind };
    });
  }

  const planned = buildPlan(agents, files, MAX_STEPS);
  if (!planned.ok) throw new AppError("BAD_REQUEST", planned.problems.join(" "));

  const admin = createAdminClient();
  const { data: task, error: taskError } = await admin
    .from("tasks")
    .insert({
      tenant_id: context.tenantId,
      created_by: context.userId,
      title: input.title,
      request: input.request,
      status: "awaiting_approval",
      workflow_id: input.workflowId,
      plan: planned.plan,
      step_budget: MAX_STEPS,
    })
    .select("id")
    .single();
  if (taskError || task === null) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not save the task.");
  const taskId = task.id as string;

  const writes = await Promise.all([
    files.length > 0
      ? admin.from("task_files").insert(files.map((file, position) => ({ task_id: taskId, file_id: file.id, tenant_id: context.tenantId, position })))
      : Promise.resolve({ error: null }),
    admin.from("task_steps").insert(
      planned.plan.steps.map((step) => ({
        task_id: taskId,
        tenant_id: context.tenantId,
        position: step.position,
        agent_id: step.agentId,
        agent_version: step.agentVersion,
        capability: step.capability,
      })),
    ),
    admin.from("approvals").insert({ task_id: taskId, tenant_id: context.tenantId, scope: "plan", summary: planned.plan }),
  ]);
  if (writes.some((write) => write.error)) {
    logger.error("task plan write failed", { taskId, codes: writes.map((write) => write.error?.code ?? null) });
    await admin
      .from("tasks")
      .update({ status: "failed", failure_reason: "The plan could not be saved.", completed_at: new Date().toISOString() })
      .eq("id", taskId);
    throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not save the task plan.");
  }

  await addEvent(taskId, context.tenantId, "task.created", "Task created.");
  await addEvent(taskId, context.tenantId, "plan.ready", `Plan ready with ${planned.plan.steps.length} step(s). Waiting for your approval.`);
  await recordAudit({ action: "task.created", actorUserId: context.userId, tenantId: context.tenantId, targetType: "task", targetId: taskId, metadata: { steps: planned.plan.steps.length } });
  return taskId;
}

export async function decidePlan(context: AuthContext, taskId: string, decision: "approve" | "reject"): Promise<void> {
  // Access check with the user's own session (row-level security) before the privileged call.
  const task = await getTaskForUser(taskId);
  if (task.status !== "awaiting_approval") throw new AppError("CONFLICT", "This plan is no longer waiting for approval.");

  const { data, error } = await createAdminClient().rpc("decide_plan", {
    p_task_id: taskId,
    p_user_id: context.userId,
    p_approve: decision === "approve",
  });
  if (error) {
    logger.error("plan decision failed", { taskId, code: error.code });
    throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not record your decision. Try again.");
  }
  if (data === "not_waiting") throw new AppError("CONFLICT", "This plan is no longer waiting for approval.");
  if (data === "expired") {
    await addEvent(taskId, task.tenant_id, "plan.expired", "The approval request expired, so the task was cancelled. Nothing was run.");
    throw new AppError("CONFLICT", "This approval request expired, so the task was cancelled. Create the task again to run it.");
  }
  await addEvent(taskId, task.tenant_id, decision === "approve" ? "plan.approved" : "plan.rejected", decision === "approve" ? "You approved the plan." : "You rejected the plan. Nothing was run.");
  await recordAudit({ action: `plan.${decision === "approve" ? "approved" : "rejected"}`, actorUserId: context.userId, tenantId: task.tenant_id, targetType: "task", targetId: taskId });
}

export async function stopTask(context: AuthContext, taskId: string): Promise<TaskStatus> {
  const task = await getTaskForUser(taskId);
  if (!canStop(task.status) && task.status !== "cancellation_requested") {
    throw new AppError("CONFLICT", "This task is not running.");
  }
  const { data, error } = await createAdminClient().rpc("request_task_stop", { p_task_id: taskId, p_stale_seconds: STALE_STEP_SECONDS });
  if (error || typeof data !== "string" || !isTaskStatus(data)) {
    throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not record the stop request. Try again.");
  }
  // The task may have finished between the check above and the locked stop request.
  if (data !== "cancelled" && data !== "cancellation_requested") {
    throw new AppError("CONFLICT", "This task had already finished, so there was nothing to stop.");
  }
  await addEvent(
    taskId,
    task.tenant_id,
    "task.stop_requested",
    data === "cancelled" ? "You stopped the task. No further steps will run." : "You stopped the task. The step in progress will be discarded when it ends.",
  );
  await recordAudit({ action: "task.stopped", actorUserId: context.userId, tenantId: task.tenant_id, targetType: "task", targetId: taskId, metadata: { result: data } });
  return data;
}

export async function pauseOrResumeTask(context: AuthContext, taskId: string, action: "pause" | "resume"): Promise<void> {
  const task = await getTaskForUser(taskId);
  const allowed = action === "pause" ? canPause(task.status) : canResume(task.status);
  if (!allowed) throw new AppError("CONFLICT", action === "pause" ? "This task cannot be paused now." : "This task is not paused.");
  const from = action === "pause" ? ["queued", "running"] : ["paused"];
  const to = action === "pause" ? "paused" : "queued";
  const { data } = await createAdminClient()
    .from("tasks")
    .update({ status: to, updated_at: new Date().toISOString() })
    .eq("id", taskId)
    .in("status", from)
    .is("cancel_requested_at", null)
    .select("id")
    .maybeSingle();
  if (data === null) throw new AppError("CONFLICT", "This task changed. Reload and try again.");
  await addEvent(taskId, task.tenant_id, `task.${action}d`, action === "pause" ? "You paused the task. No new steps will start." : "You resumed the task.");
  await recordAudit({ action: `task.${action}d`, actorUserId: context.userId, tenantId: task.tenant_id, targetType: "task", targetId: taskId });
}

/** Throw a safe error when a privileged write fails, instead of continuing silently. */
function ensure(result: { error: { code?: string } | null }, taskId: string, action: string): void {
  if (result.error) {
    logger.error("orchestrator write failed", { taskId, action, code: result.error.code });
    throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not update the task. It will continue when you retry.");
  }
}

function executorFor(task: TaskRow, userId: string): ExecutorDeps {
  const admin = createAdminClient();
  // Storage transfers of files up to 4 MB need longer than the default request timeout.
  const storage = createAdminClient({ timeoutMs: 30_000 });
  const taskId = task.id;
  const tenantId = task.tenant_id;

  return {
    async getTask() {
      const { data, error } = await admin.from("tasks").select("status, cancel_requested_at, step_budget").eq("id", taskId).single();
      if (error || data === null) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not read the task.");
      const counted = await admin
        .from("task_steps")
        .select("id", { count: "exact", head: true })
        .eq("task_id", taskId)
        .neq("status", "pending");
      ensure(counted, taskId, "count steps");
      return {
        status: data.status as TaskStatus,
        cancelRequested: data.cancel_requested_at !== null,
        stepsStarted: counted.count ?? 0,
        stepBudget: data.step_budget as number,
      };
    },
    async markRunning() {
      ensure(
        await admin.from("tasks").update({ status: "running", updated_at: new Date().toISOString() }).eq("id", taskId).eq("status", "queued").is("cancel_requested_at", null),
        taskId,
        "mark running",
      );
    },
    async nextPendingStep() {
      const { data, error } = await admin
        .from("task_steps")
        .select("id, position, capability, agent_id")
        .eq("task_id", taskId)
        .eq("status", "pending")
        .order("position")
        .limit(1)
        .maybeSingle();
      ensure({ error }, taskId, "next step");
      if (data === null) return null;
      const { data: agent, error: agentError } = await admin.from("agents").select("name, config").eq("id", data.agent_id).single();
      ensure({ error: agentError }, taskId, "load agent");
      return {
        id: data.id as string,
        position: data.position as number,
        capability: data.capability as string,
        agentName: (agent?.name as string | undefined) ?? "Agent",
        config: (agent?.config ?? {}) as Record<string, string>,
      };
    },
    async claimStep(stepId) {
      const { data, error } = await admin
        .from("task_steps")
        .update({ status: "running", started_at: new Date().toISOString(), attempt: 1 })
        .eq("id", stepId)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();
      ensure({ error }, taskId, "claim step");
      return data !== null;
    },
    async loadInputs(): Promise<InputFile[]> {
      const { data: links, error: linkError } = await admin.from("task_files").select("file_id, position").eq("task_id", taskId).order("position");
      ensure({ error: linkError }, taskId, "load file links");
      const ids = (links ?? []).map((link) => link.file_id as string);
      if (ids.length === 0) return [];
      const { data: rows, error: rowError } = await admin.from("files").select("id, original_name, kind, storage_path, deleted_at").in("id", ids);
      ensure({ error: rowError }, taskId, "load files");
      const byId = new Map((rows ?? []).map((row) => [row.id as string, row]));
      const inputs: InputFile[] = [];
      for (const id of ids) {
        const row = byId.get(id);
        // The plan was approved for these exact files. Running on fewer would change the result silently.
        if (row === undefined || row.deleted_at !== null) throw new Error("input file missing");
        const { data: blob, error } = await storage.storage.from("user-files").download(row.storage_path as string);
        if (error || blob === null) throw new Error("input file unreadable");
        inputs.push({ name: row.original_name as string, kind: row.kind as FileKind, text: await blob.text() });
      }
      return inputs;
    },
    async saveStepOutcome(stepId, outcome: StepOutcome) {
      const { data, error } = await admin.rpc("save_step_outcome", {
        p_step_id: stepId,
        p_status: outcome.status,
        p_output: outcome.status === "succeeded" ? outcome.result : null,
        p_error: outcome.status === "failed" ? outcome.error : null,
      });
      ensure({ error }, taskId, "save step");
      return data === true ? "saved" : "rejected_late";
    },
    async markStepCancelled(stepId) {
      ensure(
        await admin.from("task_steps").update({ status: "cancelled", finished_at: new Date().toISOString() }).eq("id", stepId).in("status", ["pending", "running"]),
        taskId,
        "cancel step",
      );
    },
    async failAbandonedStep(stepId) {
      ensure(
        await admin
          .from("task_steps")
          .update({ status: "failed", error: "This step stopped responding and was abandoned.", finished_at: new Date().toISOString() })
          .eq("id", stepId)
          .eq("status", "running"),
        taskId,
        "fail abandoned step",
      );
    },
    async confirmCancelled() {
      const now = new Date().toISOString();
      ensure(await admin.from("task_steps").update({ status: "cancelled", finished_at: now }).eq("task_id", taskId).in("status", ["pending", "running"]), taskId, "cancel steps");
      ensure(await admin.from("approvals").update({ status: "expired" }).eq("task_id", taskId).eq("status", "pending"), taskId, "expire approval");
      ensure(
        await admin
          .from("tasks")
          .update({ status: "cancelled", completed_at: now, updated_at: now })
          .eq("id", taskId)
          .in("status", ["cancellation_requested", "running", "queued", "paused"]),
        taskId,
        "cancel task",
      );
    },
    async finishTask(status, failureReason) {
      const now = new Date().toISOString();
      ensure(await admin.from("task_steps").update({ status: "skipped" }).eq("task_id", taskId).eq("status", "pending"), taskId, "skip steps");
      ensure(
        await admin
          .from("tasks")
          .update({ status, failure_reason: failureReason ?? null, completed_at: now, updated_at: now })
          .eq("id", taskId)
          // A task paused while its last step ran must still reach its final status.
          .in("status", ["running", "paused"])
          .is("cancel_requested_at", null),
        taskId,
        "finish task",
      );
    },
    async listStepSummaries() {
      const { data, error } = await admin.from("task_steps").select("id, status, started_at, output").eq("task_id", taskId);
      ensure({ error }, taskId, "list steps");
      return (data ?? []).map((row) => {
        const output = row.output as CapabilityResult | null;
        return {
          id: row.id as string,
          status: row.status as StepRow["status"],
          startedAt: (row.started_at as string | null) ?? null,
          failedChecks: output?.checks.filter((check) => !check.passed).length ?? 0,
          warnings: output?.warnings.length ?? 0,
        };
      });
    },
    event: (kind, message, data) => addEvent(taskId, tenantId, kind, message, data),
    async recordUsage() {
      ensure(await admin.from("usage_ledger").insert({ tenant_id: tenantId, user_id: userId, task_id: taskId, kind: "step", units: 1 }), taskId, "record usage");
    },
  };
}

/** Run up to a few steps within one request. The browser calls again while work remains. */
export async function advanceTask(context: AuthContext, taskId: string): Promise<AdvanceOutcome> {
  const task = await getTaskForUser(taskId);
  await enforceRateLimit(`task-advance:${context.userId}`, 60, 120);
  const deps = executorFor(task, context.userId);
  const deadline = Date.now() + 20_000;
  let outcome: AdvanceOutcome = "not_runnable";
  for (let i = 0; i < 3 && Date.now() < deadline; i += 1) {
    outcome = await advance(deps);
    if (outcome !== "ran_step") break;
  }
  return outcome;
}
