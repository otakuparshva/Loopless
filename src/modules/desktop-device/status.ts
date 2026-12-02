// Desktop companion status rules shared by the server and the browser. No Node-only imports.

/** A companion is "online" if it sent a heartbeat this recently. It sends one every 20 s. */
export const ONLINE_WINDOW_MS = 60_000;

// ---------------------------------------------------------------------------- Kiro status

export const KIRO_STATUSES = ["unknown", "ready", "not_installed", "signed_out", "error"] as const;
export type KiroStatus = (typeof KIRO_STATUSES)[number];

export type DeviceSummary = {
  id: string;
  name: string;
  kiroStatus: KiroStatus;
  kiroVersion: string | null;
  companionVersion: string | null;
  lastSeenAt: string | null;
  createdAt: string;
};

export type ConnectionState = "not_connected" | "offline" | "kiro_missing" | "kiro_signed_out" | "kiro_problem" | "ready";

export type KiroConnection = {
  state: ConnectionState;
  label: string;
  detail: string;
  device: DeviceSummary | null;
  /** True when at least one computer is connected, so a Kiro job can be queued for it. */
  canQueue: boolean;
};

export function isOnline(device: DeviceSummary, now: number): boolean {
  if (device.lastSeenAt === null) return false;
  return now - Date.parse(device.lastSeenAt) <= ONLINE_WINDOW_MS;
}

/** Summarise the user's connected computers (already filtered to non-revoked ones). */
export function connectionState(devices: DeviceSummary[], now: number): KiroConnection {
  if (devices.length === 0) {
    return {
      state: "not_connected",
      label: "Not connected",
      detail: "No computer is connected. Built-in agents still work. Connect Kiro on your computer to run free-form tasks.",
      device: null,
      canQueue: false,
    };
  }
  const online = devices.filter((device) => isOnline(device, now));
  const ready = online.find((device) => device.kiroStatus === "ready");
  if (ready) {
    return { state: "ready", label: "Kiro ready", detail: `Kiro is ready on ${ready.name}.`, device: ready, canQueue: true };
  }
  const first = online[0];
  if (first === undefined) {
    const latest = [...devices].sort((a, b) => Date.parse(b.lastSeenAt ?? b.createdAt) - Date.parse(a.lastSeenAt ?? a.createdAt))[0] ?? null;
    return {
      state: "offline",
      label: "Computer offline",
      detail: "Your connected computer is not responding. Start the Loopless companion on it. Kiro jobs wait until it is back.",
      device: latest,
      canQueue: true,
    };
  }
  switch (first.kiroStatus) {
    case "not_installed":
      return { state: "kiro_missing", label: "Kiro CLI not found", detail: `The companion on ${first.name} cannot find Kiro CLI. Install it, then restart the companion.`, device: first, canQueue: true };
    case "signed_out":
      return { state: "kiro_signed_out", label: "Kiro signed out", detail: `Kiro CLI on ${first.name} is not signed in. Run "kiro-cli login" on that computer.`, device: first, canQueue: true };
    default:
      return { state: "kiro_problem", label: "Checking Kiro", detail: `The companion on ${first.name} is online but has not confirmed that Kiro CLI works yet.`, device: first, canQueue: true };
  }
}

// ---------------------------------------------------------------------------- Jobs

export const JOB_STATUSES = ["queued", "claimed", "awaiting_consent", "running", "succeeded", "failed", "cancelled", "declined"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];
export const FINAL_JOB_STATUSES: readonly JobStatus[] = ["succeeded", "failed", "cancelled", "declined"];

export function isFinalJobStatus(status: string): boolean {
  return (FINAL_JOB_STATUSES as readonly string[]).includes(status);
}

export function jobStatusLabel(status: JobStatus): { label: string; tone: "neutral" | "active" | "attention" | "success" | "warning" | "danger" } {
  switch (status) {
    case "queued":
      return { label: "Waiting for your computer", tone: "neutral" };
    case "claimed":
      return { label: "Received by your computer", tone: "active" };
    case "awaiting_consent":
      return { label: "Waiting for your approval on your computer", tone: "attention" };
    case "running":
      return { label: "Kiro is working", tone: "active" };
    case "succeeded":
      return { label: "Completed", tone: "success" };
    case "failed":
      return { label: "Failed", tone: "danger" };
    case "cancelled":
      return { label: "Stopped", tone: "neutral" };
    case "declined":
      return { label: "Declined on your computer", tone: "warning" };
  }
}

const REPORTABLE: readonly JobStatus[] = ["awaiting_consent", "running", "succeeded", "failed", "cancelled", "declined"];
const ACTIVITY_KINDS = ["info", "tool", "permission", "warning"] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export type JobReport = {
  status: JobStatus | null;
  output: string;
  activity: Array<{ kind: ActivityKind; text: string }>;
  error: string | null;
};

export const MAX_OUTPUT_CHUNK = 20_000;

/** Validate a report sent by a companion. Returns null for anything malformed. */
export function parseJobReport(body: unknown): JobReport | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;
  const value = body as Record<string, unknown>;

  let status: JobStatus | null = null;
  if (value.status !== undefined && value.status !== null) {
    if (typeof value.status !== "string" || !(REPORTABLE as readonly string[]).includes(value.status)) return null;
    status = value.status as JobStatus;
  }

  const output = value.output ?? "";
  if (typeof output !== "string" || output.length > MAX_OUTPUT_CHUNK) return null;

  const rawActivity = value.activity ?? [];
  if (!Array.isArray(rawActivity) || rawActivity.length > 20) return null;
  const activity: JobReport["activity"] = [];
  for (const item of rawActivity) {
    if (typeof item !== "object" || item === null) return null;
    const { kind, text } = item as { kind?: unknown; text?: unknown };
    if (typeof kind !== "string" || !(ACTIVITY_KINDS as readonly string[]).includes(kind)) return null;
    if (typeof text !== "string" || text.length === 0) return null;
    activity.push({ kind: kind as ActivityKind, text: text.slice(0, 300) });
  }

  const error = value.error ?? null;
  if (error !== null && typeof error !== "string") return null;

  return { status, output, activity, error: error === null ? null : error.slice(0, 2000) };
}

export function parseHeartbeat(body: unknown): { kiroStatus: KiroStatus; kiroVersion: string | null; companionVersion: string | null } | null {
  if (typeof body !== "object" || body === null) return null;
  const value = body as Record<string, unknown>;
  if (typeof value.kiroStatus !== "string" || !(KIRO_STATUSES as readonly string[]).includes(value.kiroStatus)) return null;
  const text = (input: unknown, max: number) => (typeof input === "string" && input.trim() !== "" ? input.trim().slice(0, max) : null);
  return { kiroStatus: value.kiroStatus as KiroStatus, kiroVersion: text(value.kiroVersion, 60), companionVersion: text(value.companionVersion, 30) };
}

/** Computer names come from the companion; keep them short and printable. */
export function cleanDeviceName(input: unknown): string {
  const name = typeof input === "string" ? input.replace(/[^\p{L}\p{N} ._'()-]/gu, "").trim().slice(0, 60) : "";
  return name === "" ? "My computer" : name;
}
