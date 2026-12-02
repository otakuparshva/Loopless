import "server-only";

import { AppError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/guards.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { createUserClient } from "@/lib/supabase/server";
import { recordAudit } from "@/modules/audit/audit.server";
import type { AuthContext } from "@/modules/identity/auth.server";
import { agentBriefing, mentionedKiroAgents } from "@/modules/kiro-agents/catalog";
import {
  PAIRING_TTL_MS,
  cleanDeviceName,
  connectionState,
  isOnline,
  generateDeviceToken,
  generatePairingCode,
  hashSecret,
  normalizePairingCode,
  parseBearerToken,
  type DeviceSummary,
  type JobReport,
  type JobStatus,
  type KiroConnection,
  type KiroStatus,
} from "./core";

type DeviceRow = {
  id: string;
  name: string;
  kiro_status: KiroStatus;
  kiro_version: string | null;
  companion_version: string | null;
  last_seen_at: string | null;
  created_at: string;
};

function toSummary(row: DeviceRow): DeviceSummary {
  return {
    id: row.id,
    name: row.name,
    kiroStatus: row.kiro_status,
    kiroVersion: row.kiro_version,
    companionVersion: row.companion_version,
    lastSeenAt: row.last_seen_at,
    createdAt: row.created_at,
  };
}

// ---------------------------------------------------------------------------- Signed-in user side

/** The user's connected (not revoked) computers, read under row-level security. */
export async function listDevices(): Promise<DeviceSummary[]> {
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("companion_devices")
    .select("id, name, kiro_status, kiro_version, companion_version, last_seen_at, created_at")
    .is("revoked_at", null)
    .order("created_at", { ascending: false });
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not load your connected computers.");
  return ((data ?? []) as DeviceRow[]).map(toSummary);
}

/** Devices with their online flag plus the overall state, for the Local Kiro page. */
export async function getKiroOverview(): Promise<{ connection: KiroConnection; devices: Array<DeviceSummary & { online: boolean }> }> {
  const devices = await listDevices();
  const now = Date.now();
  return { connection: connectionState(devices, now), devices: devices.map((item) => ({ ...item, online: isOnline(item, now) })) };
}

/** Connection state for the status shown across the app. Never throws: unknown means not connected. */
export async function getKiroConnection(): Promise<KiroConnection> {
  try {
    return connectionState(await listDevices(), Date.now());
  } catch {
    return connectionState([], Date.now());
  }
}

export async function createPairingCode(context: AuthContext): Promise<{ code: string; expiresAt: string }> {
  await enforceRateLimit(`companion-code:${context.userId}`, 3600, 10);
  const admin = createAdminClient();
  // Only one code is valid at a time.
  await admin.from("companion_pairings").delete().eq("user_id", context.userId).is("used_at", null);
  const code = generatePairingCode();
  const expiresAt = new Date(Date.now() + PAIRING_TTL_MS).toISOString();
  const { error } = await admin.from("companion_pairings").insert({ code_hash: hashSecret(code), tenant_id: context.tenantId, user_id: context.userId, expires_at: expiresAt });
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not create a connection code. Try again.");
  await recordAudit({ action: "companion.code_created", actorUserId: context.userId, tenantId: context.tenantId });
  return { code, expiresAt };
}

export async function revokeDevice(context: AuthContext, deviceId: string): Promise<void> {
  const supabase = await createUserClient();
  const { data: row } = await supabase.from("companion_devices").select("id").eq("id", deviceId).is("revoked_at", null).maybeSingle();
  if (row === null) throw new AppError("NOT_FOUND", "That computer was not found.");
  const admin = createAdminClient();
  const { error } = await admin.from("companion_devices").update({ revoked_at: new Date().toISOString() }).eq("id", deviceId).eq("user_id", context.userId);
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not disconnect that computer.");
  // Jobs that computer was working on can no longer report, so end them now.
  await admin
    .from("kiro_jobs")
    .update({ status: "failed", cancel_requested: true, error: "The computer was disconnected.", finished_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("device_id", deviceId)
    .in("status", ["claimed", "awaiting_consent", "running"]);
  await recordAudit({ action: "companion.revoked", actorUserId: context.userId, tenantId: context.tenantId, targetType: "companion_device", targetId: deviceId });
}

export type KiroJobRow = {
  id: string;
  title: string;
  prompt: string;
  file_ids: string[];
  allow_edits: boolean;
  status: JobStatus;
  cancel_requested: boolean;
  output: string;
  activity: Array<{ at: string; kind: string; text: string }>;
  error: string | null;
  device_id: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
};

const JOB_COLUMNS = "id, title, prompt, file_ids, allow_edits, status, cancel_requested, output, activity, error, device_id, created_at, started_at, finished_at";

export async function listKiroJobs(limit = 50): Promise<Array<Pick<KiroJobRow, "id" | "title" | "status" | "created_at">>> {
  const supabase = await createUserClient();
  const { data, error } = await supabase.from("kiro_jobs").select("id, title, status, created_at").order("created_at", { ascending: false }).limit(limit);
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not load your Kiro jobs.");
  return (data ?? []) as Array<Pick<KiroJobRow, "id" | "title" | "status" | "created_at">>;
}

export async function getKiroJob(jobId: string): Promise<KiroJobRow> {
  const supabase = await createUserClient();
  const { data, error } = await supabase.from("kiro_jobs").select(JOB_COLUMNS).eq("id", jobId).maybeSingle();
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not load this Kiro job.");
  if (data === null) throw new AppError("NOT_FOUND", "That Kiro job was not found.");
  return data as KiroJobRow;
}

export async function createKiroJob(
  context: AuthContext,
  input: { title: string; prompt: string; fileIds: string[]; allowEdits: boolean },
): Promise<string> {
  await enforceRateLimit(`kiro-job:${context.userId}`, 3600, 30);
  const connection = connectionState(await listDevices(), Date.now());
  if (!connection.canQueue) throw new AppError("BAD_REQUEST", "Connect a computer with Kiro before creating a Kiro job.");

  if (input.fileIds.length > 0) {
    // Row-level security confirms every file belongs to this user's workspace.
    const supabase = await createUserClient();
    const { data } = await supabase.from("files").select("id").in("id", input.fileIds).is("deleted_at", null);
    if ((data ?? []).length !== new Set(input.fileIds).size) throw new AppError("NOT_FOUND", "One of the chosen files was not found.");
  }

  const { data, error } = await createAdminClient()
    .from("kiro_jobs")
    .insert({ tenant_id: context.tenantId, user_id: context.userId, title: input.title, prompt: input.prompt, file_ids: [...new Set(input.fileIds)], allow_edits: input.allowEdits })
    .select("id")
    .single();
  if (error || data === null) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not create the Kiro job.");
  await recordAudit({ action: "kiro_job.created", actorUserId: context.userId, tenantId: context.tenantId, targetType: "kiro_job", targetId: data.id as string, metadata: { files: input.fileIds.length, allowEdits: input.allowEdits } });
  return data.id as string;
}

export async function stopKiroJob(context: AuthContext, jobId: string): Promise<string> {
  const { data, error } = await createAdminClient().rpc("request_kiro_job_stop", { p_job_id: jobId, p_user_id: context.userId });
  if (error) {
    if (error.code === "LP004") throw new AppError("NOT_FOUND", "That Kiro job was not found.");
    throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not stop the job. Try again.");
  }
  await recordAudit({ action: "kiro_job.stop_requested", actorUserId: context.userId, tenantId: context.tenantId, targetType: "kiro_job", targetId: jobId });
  return data as string;
}

// ---------------------------------------------------------------------------- Companion side

export type DeviceIdentity = { deviceId: string; userId: string; tenantId: string };

/**
 * Authenticate a request from a companion by its bearer token. Companions are not
 * browsers: a request carrying an Origin header came from a web page and is refused,
 * which stops other websites from using a token even if they somehow obtained one.
 */
export async function authenticateDevice(request: Request): Promise<DeviceIdentity> {
  if (request.headers.get("origin") !== null) throw new AppError("FORBIDDEN", "This request was refused.");
  const token = parseBearerToken(request.headers.get("authorization"));
  if (token === null) throw new AppError("UNAUTHENTICATED", "The companion is not connected. Pair it again.");
  const { data, error } = await createAdminClient()
    .from("companion_devices")
    .select("id, user_id, tenant_id")
    .eq("token_hash", hashSecret(token))
    .is("revoked_at", null)
    .maybeSingle();
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless is temporarily unavailable.");
  if (data === null) throw new AppError("UNAUTHENTICATED", "This computer was disconnected from Loopless. Pair it again.");
  return { deviceId: data.id as string, userId: data.user_id as string, tenantId: data.tenant_id as string };
}

export async function pairDevice(input: { code: unknown; name: unknown; companionVersion: unknown; clientKey: string }): Promise<{ token: string; deviceId: string }> {
  // Codes have about 40 bits of entropy and expire in 10 minutes; this limit makes
  // guessing impractical.
  await enforceRateLimit(`companion-pair:${input.clientKey}`, 900, 10);
  const code = normalizePairingCode(input.code);
  if (code === null) throw new AppError("BAD_REQUEST", "That connection code is not valid. Check it and try again.");
  const token = generateDeviceToken();
  const version = typeof input.companionVersion === "string" ? input.companionVersion.slice(0, 30) : null;
  const { data, error } = await createAdminClient().rpc("pair_companion_device", {
    p_code_hash: hashSecret(code),
    p_token_hash: hashSecret(token),
    p_name: cleanDeviceName(input.name),
    p_companion_version: version,
  });
  if (error) {
    if (error.code === "LP001") throw new AppError("BAD_REQUEST", "That connection code is wrong or has expired. Create a new one in Loopless.");
    if (error.code === "LP002") throw new AppError("CONFLICT", "You already have 5 connected computers. Disconnect one in Loopless first.");
    throw new AppError("DATABASE_UNAVAILABLE", "Loopless is temporarily unavailable.");
  }
  const deviceId = data as string;
  const { data: device } = await createAdminClient().from("companion_devices").select("user_id, tenant_id").eq("id", deviceId).single();
  await recordAudit({ action: "companion.paired", actorUserId: (device?.user_id as string) ?? null, tenantId: (device?.tenant_id as string) ?? null, targetType: "companion_device", targetId: deviceId });
  return { token, deviceId };
}

export async function recordHeartbeat(device: DeviceIdentity, status: { kiroStatus: KiroStatus; kiroVersion: string | null; companionVersion: string | null }): Promise<void> {
  const { error } = await createAdminClient()
    .from("companion_devices")
    .update({ last_seen_at: new Date().toISOString(), kiro_status: status.kiroStatus, kiro_version: status.kiroVersion, companion_version: status.companionVersion })
    .eq("id", device.deviceId)
    .is("revoked_at", null);
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless is temporarily unavailable.");
}

export type ClaimedJob = {
  id: string;
  title: string;
  prompt: string;
  /** Role instructions for the @agents the request mentions. Empty when none. */
  briefing: string;
  agents: Array<{ handle: string; name: string }>;
  allowEdits: boolean;
  files: Array<{ name: string; kind: string; sizeBytes: number; url: string }>;
};

export async function claimJob(device: DeviceIdentity): Promise<ClaimedJob | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("claim_kiro_job", { p_device_id: device.deviceId });
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless is temporarily unavailable.");
  const row = ((data ?? []) as Array<{ job_id: string; job_title: string; job_prompt: string; job_file_ids: string[]; job_allow_edits: boolean }>)[0];
  if (row === undefined) return null;

  const files: ClaimedJob["files"] = [];
  if (row.job_file_ids.length > 0) {
    const { data: fileRows } = await admin
      .from("files")
      .select("id, original_name, kind, size_bytes, storage_path")
      .in("id", row.job_file_ids)
      .eq("tenant_id", device.tenantId)
      .is("deleted_at", null);
    for (const file of (fileRows ?? []) as Array<{ original_name: string; kind: string; size_bytes: number; storage_path: string }>) {
      // Short-lived link: the companion downloads the file straight away.
      const { data: signed } = await admin.storage.from("user-files").createSignedUrl(file.storage_path, 120);
      if (signed?.signedUrl) files.push({ name: file.original_name, kind: file.kind, sizeBytes: file.size_bytes, url: signed.signedUrl });
    }
  }
  const team = mentionedKiroAgents(row.job_prompt);
  return {
    id: row.job_id,
    title: row.job_title,
    prompt: row.job_prompt,
    briefing: agentBriefing(team),
    agents: team.map((item) => ({ handle: item.handle, name: item.name })),
    allowEdits: row.job_allow_edits,
    files,
  };
}

export async function reportJob(device: DeviceIdentity, jobId: string, report: JobReport): Promise<{ cancelRequested: boolean }> {
  const at = new Date().toISOString();
  const { data, error } = await createAdminClient().rpc("report_kiro_job", {
    p_job_id: jobId,
    p_device_id: device.deviceId,
    p_status: report.status,
    p_output: report.output,
    p_activity: report.activity.map((item) => ({ at, ...item })),
    p_error: report.error,
  });
  if (error) {
    if (error.code === "LP004") throw new AppError("NOT_FOUND", "That job is not assigned to this computer.");
    if (error.code === "LP005") throw new AppError("CONFLICT", "That job has already finished.");
    if (error.code === "LP006") throw new AppError("CONFLICT", "That status change is not allowed.");
    throw new AppError("DATABASE_UNAVAILABLE", "Loopless is temporarily unavailable.");
  }
  return { cancelRequested: data === true };
}
