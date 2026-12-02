"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";

import { AppError, actionError, type ActionResult } from "@/lib/errors";
import { assertUuid, textField } from "@/lib/guards.server";
import { logger } from "@/lib/logging.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { createUserClient } from "@/lib/supabase/server";
import { createAgent, archiveAgent, createWorkflow, deleteWorkflow } from "@/modules/agent-registry/service.server";
import { recordAudit } from "@/modules/audit/audit.server";
import { deleteFile, uploadFile, type FileRow } from "@/modules/file/service.server";
import { hasRole, requireAuth } from "@/modules/identity/auth.server";
import { createTask, decidePlan, pauseOrResumeTask, stopTask } from "@/modules/task/service.server";

export type FormState = { ok: boolean; message?: string } | null;

function fail(error: unknown): FormState {
  // Let Next.js redirects through, such as requireAuth() sending an expired session to sign-in.
  unstable_rethrow(error);
  if (!(error instanceof AppError)) logger.error("action failed", { error });
  return actionError(error);
}

// ---------------------------------------------------------------------------- Tasks

export async function createTaskAction(_prev: FormState, form: FormData): Promise<FormState> {
  let taskId: string;
  try {
    const context = await requireAuth();
    const request = textField(form, "request", { min: 1, max: 4000, label: "The task description" });
    const titleInput = textField(form, "title", { max: 120, label: "The title" });
    const title = titleInput || request.replace(/\s+/g, " ").slice(0, 80);
    const agentIds = form.getAll("agentId").map((value) => assertUuid(value, "agent"));
    const fileIds = form.getAll("fileId").map((value) => assertUuid(value, "file"));
    const workflowRaw = form.get("workflowId");
    const workflowId = typeof workflowRaw === "string" && workflowRaw !== "" ? assertUuid(workflowRaw, "workflow") : null;
    if (agentIds.length === 0) throw new AppError("BAD_REQUEST", "Choose at least one agent to carry out the task.");
    taskId = await createTask(context, { title, request, agentIds, fileIds, workflowId });
  } catch (error) {
    return fail(error);
  }
  revalidatePath("/", "layout");
  redirect(`/tasks/${taskId}`);
}

const TASK_CONTROLS = ["approve", "reject", "stop", "pause", "resume"] as const;
type TaskControl = (typeof TASK_CONTROLS)[number];

export async function taskControlAction(taskId: string, action: TaskControl): Promise<ActionResult> {
  try {
    const context = await requireAuth();
    const id = assertUuid(taskId, "task");
    // Server actions can be called with any value, so the action is validated, not trusted.
    if (!(TASK_CONTROLS as readonly string[]).includes(action)) throw new AppError("BAD_REQUEST", "That action is not available.");
    if (action === "approve" || action === "reject") await decidePlan(context, id, action);
    else if (action === "stop") await stopTask(context, id);
    else if (action === "pause" || action === "resume") await pauseOrResumeTask(context, id, action);
    revalidatePath("/", "layout");
    return { ok: true, data: undefined };
  } catch (error) {
    unstable_rethrow(error);
    if (!(error instanceof AppError)) logger.error("task control failed", { action, error });
    return actionError(error);
  }
}

// ---------------------------------------------------------------------------- Files

export async function uploadFilesAction(form: FormData): Promise<ActionResult<{ uploaded: FileRow[]; problems: string[] }>> {
  try {
    const context = await requireAuth();
    const files = form.getAll("files").filter((value): value is File => value instanceof File && value.size > 0);
    if (files.length === 0) throw new AppError("BAD_REQUEST", "Choose at least one file.");
    // The browser sends one file per request so each stays within the request size limit.
    if (files.length > 1) throw new AppError("BAD_REQUEST", "Upload one file at a time.");
    const uploaded: FileRow[] = [];
    const problems: string[] = [];
    for (const file of files) {
      try {
        uploaded.push(await uploadFile(context, file));
      } catch (error) {
        problems.push(error instanceof AppError ? error.safeMessage : `${file.name} could not be uploaded.`);
      }
    }
    revalidatePath("/files");
    return { ok: true, data: { uploaded, problems } };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(error);
  }
}

export async function deleteFileAction(form: FormData): Promise<void> {
  const context = await requireAuth();
  await deleteFile(context, assertUuid(form.get("fileId"), "file"));
  revalidatePath("/files");
}

// ---------------------------------------------------------------------------- Agents and workflows

export type AgentFormState = { ok: boolean; message?: string; reuse?: { id: string; name: string } } | null;

export async function createAgentAction(_prev: AgentFormState, form: FormData): Promise<AgentFormState> {
  try {
    const context = await requireAuth();
    const capability = textField(form, "capability", { min: 1, max: 40, label: "What the agent does" });
    const config: Record<string, string> = {};
    for (const [key, value] of form.entries()) {
      if (key.startsWith("config.") && typeof value === "string") config[key.slice(7)] = value.trim();
    }
    const result = await createAgent(context, {
      name: textField(form, "name", { min: 2, max: 80, label: "The name" }),
      purpose: textField(form, "purpose", { min: 10, max: 500, label: "The purpose" }),
      capability,
      config,
      gapReason: textField(form, "gapReason", { max: 500, label: "The reason" }),
    });
    if (result.outcome === "reuse") {
      return {
        ok: false,
        message: `"${result.existingName}" already does exactly this. Loopless reuses it instead of creating a copy.`,
        reuse: { id: result.existingId, name: result.existingName },
      };
    }
    revalidatePath("/agents");
  } catch (error) {
    return fail(error);
  }
  redirect("/agents?created=1");
}

export async function archiveAgentAction(form: FormData): Promise<void> {
  const context = await requireAuth();
  await archiveAgent(context, assertUuid(form.get("agentId"), "agent"));
  revalidatePath("/agents");
}

export async function createWorkflowAction(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    const context = await requireAuth();
    const agentIds = form
      .getAll("step")
      .filter((value) => typeof value === "string" && value !== "")
      .map((value) => assertUuid(value, "agent"));
    await createWorkflow(context, {
      name: textField(form, "name", { min: 2, max: 80, label: "The name" }),
      description: textField(form, "description", { max: 500, label: "The description" }),
      agentIds,
    });
    revalidatePath("/workflows");
    return { ok: true, message: "Workflow saved." };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteWorkflowAction(form: FormData): Promise<void> {
  const context = await requireAuth();
  await deleteWorkflow(context, assertUuid(form.get("workflowId"), "workflow"));
  revalidatePath("/workflows");
}

// ---------------------------------------------------------------------------- Settings

export async function saveProfileAction(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    const context = await requireAuth();
    const displayName = textField(form, "displayName", { max: 80, label: "The display name" });
    const theme = form.get("theme") === "ashes" ? "ashes" : "dark";
    const memoryEnabled = form.get("memoryEnabled") === "on";
    // Column-level privileges allow the user to change only these profile fields.
    const supabase = await createUserClient();
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName || null, theme, memory_enabled: memoryEnabled, updated_at: new Date().toISOString() })
      .eq("user_id", context.userId);
    if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not save your settings.");
    (await cookies()).set("theme", theme, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
    if (memoryEnabled !== context.memoryEnabled) {
      await recordAudit({ action: memoryEnabled ? "memory.enabled" : "memory.disabled", actorUserId: context.userId, tenantId: context.tenantId });
    }
    revalidatePath("/", "layout");
    return { ok: true, message: "Settings saved." };
  } catch (error) {
    return fail(error);
  }
}

export async function addMemoryAction(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    const context = await requireAuth();
    if (!context.memoryEnabled) throw new AppError("CONFLICT", "Turn on memory before saving notes.");
    const content = textField(form, "content", { min: 1, max: 1000, label: "The note" });
    const supabase = await createUserClient();
    const { error } = await supabase.from("memory_items").insert({ tenant_id: context.tenantId, user_id: context.userId, content });
    if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not save the note.");
    revalidatePath("/settings");
    return { ok: true, message: "Note saved." };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteMemoryAction(form: FormData): Promise<void> {
  await requireAuth();
  const supabase = await createUserClient();
  const { error } = await supabase.from("memory_items").delete().eq("id", assertUuid(form.get("memoryId"), "note"));
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not delete the note.");
  revalidatePath("/settings");
}

export async function clearMemoryAction(): Promise<void> {
  const context = await requireAuth();
  const supabase = await createUserClient();
  const { error } = await supabase.from("memory_items").delete().eq("user_id", context.userId);
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not delete your notes.");
  await recordAudit({ action: "memory.cleared", actorUserId: context.userId, tenantId: context.tenantId });
  revalidatePath("/settings");
}

export type MfaEnrolState = { ok: boolean; message?: string; factorId?: string; qrCode?: string; secret?: string } | null;

export async function startMfaEnrolAction(): Promise<MfaEnrolState> {
  try {
    await requireAuth();
    const supabase = await createUserClient();
    // Remove unfinished enrolments so a new QR code can be issued.
    const { data: factors } = await supabase.auth.mfa.listFactors();
    for (const factor of factors?.all ?? []) {
      if (factor.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Loopless authenticator" });
    if (error || !data) return { ok: false, message: "Loopless could not start two-step verification setup." };
    return { ok: true, factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
  } catch (error) {
    return fail(error);
  }
}

export async function confirmMfaEnrolAction(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    const context = await requireAuth();
    const factorId = textField(form, "factorId", { min: 1, max: 100, label: "The setup" });
    const code = String(form.get("code") ?? "").replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) throw new AppError("BAD_REQUEST", "Enter the 6-digit code from your authenticator app.");
    const supabase = await createUserClient();
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) throw new AppError("BAD_REQUEST", "That code is not correct. Codes change every 30 seconds.");
    await recordAudit({ action: "auth.mfa_enrolled", actorUserId: context.userId, tenantId: context.tenantId });
    revalidatePath("/settings");
    return { ok: true, message: "Two-step verification is on." };
  } catch (error) {
    return fail(error);
  }
}

// ---------------------------------------------------------------------------- Administration

/** Admin actions require the admin role and a session verified with a second factor. */
async function requireAdmin() {
  const context = await requireAuth();
  if (!hasRole(context, "admin")) throw new AppError("FORBIDDEN", "You do not have access to this.");
  if (context.assurance !== "aal2") throw new AppError("FORBIDDEN", "Sign in with two-step verification to use administration.");
  return context;
}

export async function setDeveloperRoleAction(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    const context = await requireAdmin();
    const email = textField(form, "email", { min: 3, max: 254, label: "The email" }).toLowerCase();
    const grant = form.get("grant") === "yes";
    const admin = createAdminClient();
    const { data: list, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not look up the user.");
    const target = list.users.find((user) => user.email?.toLowerCase() === email);
    if (!target) throw new AppError("NOT_FOUND", "No account uses that email address.");
    // Only the developer role is managed here. Admin rights are granted outside the application.
    const { error } = grant
      ? await admin.from("platform_roles").upsert({ user_id: target.id, role: "developer", granted_by: context.userId })
      : await admin.from("platform_roles").delete().eq("user_id", target.id).eq("role", "developer");
    if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not change the role.");
    await recordAudit({ action: grant ? "role.developer_granted" : "role.developer_revoked", actorUserId: context.userId, tenantId: null, targetType: "user", targetId: target.id });
    revalidatePath("/admin");
    return { ok: true, message: grant ? "Developer role granted." : "Developer role removed." };
  } catch (error) {
    return fail(error);
  }
}
