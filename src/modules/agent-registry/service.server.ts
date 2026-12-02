import "server-only";

import { AppError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/guards.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { createUserClient } from "@/lib/supabase/server";
import { recordAudit } from "@/modules/audit/audit.server";
import type { AuthContext } from "@/modules/identity/auth.server";
import { getCapability } from "./capabilities";
import { checkForDuplicate, slugify, type AgentSummary } from "./dedup";
import { fingerprintFor, normaliseConfig } from "./fingerprint";

export type AgentRow = {
  id: string;
  tenant_id: string | null;
  slug: string;
  name: string;
  purpose: string;
  capability: string;
  config: Record<string, string>;
  fingerprint: string;
  risk: "low" | "medium" | "high";
  version: number;
  gap_reason: string | null;
  created_at: string;
};

const AGENT_COLUMNS = "id, tenant_id, slug, name, purpose, capability, config, fingerprint, risk, version, gap_reason, created_at";

/** Prebuilt agents plus the tenant's own active agents. Row-level security filters the rest. */
export async function listAgents(): Promise<AgentRow[]> {
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("agents")
    .select(AGENT_COLUMNS)
    .eq("status", "active")
    .order("tenant_id", { ascending: true, nullsFirst: true })
    .order("name");
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not load the agents.");
  return (data ?? []) as AgentRow[];
}

function toSummary(agent: AgentRow): AgentSummary {
  return {
    id: agent.id,
    name: agent.name,
    capability: agent.capability,
    config: agent.config,
    fingerprint: agent.fingerprint,
    isPrebuilt: agent.tenant_id === null,
  };
}

export type CreateAgentInput = {
  name: string;
  purpose: string;
  capability: string;
  config: Record<string, string>;
  gapReason: string;
};

export type CreateAgentResult =
  | { outcome: "created"; agentId: string }
  | { outcome: "reuse"; existingId: string; existingName: string };

/** Create a saved custom agent, enforcing the no-duplicate rule (agent.md section 3.1). */
export async function createAgent(context: AuthContext, input: CreateAgentInput): Promise<CreateAgentResult> {
  await enforceRateLimit(`agent-create:${context.userId}`, 3600, 20);

  const capability = getCapability(input.capability);
  if (capability === undefined) throw new AppError("BAD_REQUEST", "Choose what the agent should do.");

  const allowed = new Map(capability.configFields.map((field) => [field.key, field]));
  const config: Record<string, string> = {};
  for (const [key, value] of Object.entries(input.config)) {
    const field = allowed.get(key);
    if (field === undefined) throw new AppError("BAD_REQUEST", "The agent has a setting that this capability does not support.");
    if (value.length > field.maxLength) throw new AppError("BAD_REQUEST", `${field.label} is too long.`);
    if (field.type === "select" && value.trim() !== "" && !(field.options ?? []).some((option) => option.value === value.trim())) {
      throw new AppError("BAD_REQUEST", `Choose one of the options for ${field.label}.`);
    }
    config[key] = value;
  }
  const cleaned = normaliseConfig(config);
  const normalised = normaliseConfig(capability.canonicalConfig ? capability.canonicalConfig(cleaned) : cleaned);
  for (const field of capability.configFields) {
    if (field.required && !normalised[field.key]) throw new AppError("BAD_REQUEST", `${field.label} is required.`);
  }
  const problem = capability.validateConfig?.(normalised) ?? null;
  if (problem !== null) throw new AppError("BAD_REQUEST", problem);

  const available = await listAgents();
  const check = checkForDuplicate({ capability: capability.key, config: normalised }, available.map(toSummary));
  if (check.outcome === "equivalent") {
    return { outcome: "reuse", existingId: check.existing.id, existingName: check.existing.name };
  }
  // A reason is only needed when agents with the same capability already exist (agent.md 3.1).
  if (check.outcome === "similar" && input.gapReason.length < 10) {
    throw new AppError("BAD_REQUEST", `Agents that do this already exist (${check.similar.map((agent) => agent.name).join(", ")}). Explain in at least 10 characters why they do not cover this need.`);
  }

  const slugBase = slugify(input.name);
  // Include archived agents: their slugs stay reserved by the database's unique index.
  const { data: slugRows, error: slugError } = await createAdminClient().from("agents").select("slug").eq("tenant_id", context.tenantId);
  if (slugError) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not check agent names.");
  const taken = new Set((slugRows ?? []).map((row) => row.slug as string));
  let slug = slugBase;
  for (let n = 2; taken.has(slug); n += 1) slug = `${slugBase}-${n}`.slice(0, 63);

  const { data, error } = await createAdminClient()
    .from("agents")
    .insert({
      tenant_id: context.tenantId,
      created_by: context.userId,
      slug,
      name: input.name,
      purpose: input.purpose,
      capability: capability.key,
      config: normalised,
      fingerprint: fingerprintFor(capability.key, normalised),
      risk: "low",
      // Required by the database for custom agents; recorded automatically when no agent did this yet.
      gap_reason: input.gapReason || `No existing agent offered "${capability.label}" with these settings.`.slice(0, 500),
    })
    .select("id")
    .single();
  if (error || data === null) {
    // 23505: unique violation, raised if an equivalent agent was created concurrently.
    if (error?.code === "23505") throw new AppError("CONFLICT", "An agent with the same settings or name already exists.");
    throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not save the agent.");
  }

  await recordAudit({
    action: "agent.created",
    actorUserId: context.userId,
    tenantId: context.tenantId,
    targetType: "agent",
    targetId: data.id as string,
    metadata: { capability: capability.key, gapReason: input.gapReason, similarTo: check.outcome === "similar" ? check.similar.map((agent) => agent.id) : [] },
  });
  return { outcome: "created", agentId: data.id as string };
}

export async function archiveAgent(context: AuthContext, agentId: string): Promise<void> {
  const supabase = await createUserClient();
  const { data: row } = await supabase.from("agents").select("id, tenant_id").eq("id", agentId).maybeSingle();
  // Prebuilt agents (tenant_id null) are maintained by Loopless and cannot be archived by users.
  if (row === null || row.tenant_id !== context.tenantId) throw new AppError("NOT_FOUND", "That agent was not found.");
  const { error } = await createAdminClient()
    .from("agents")
    .update({ status: "archived", updated_at: new Date().toISOString() })
    .eq("id", agentId)
    .eq("tenant_id", context.tenantId);
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not archive the agent.");
  await recordAudit({ action: "agent.archived", actorUserId: context.userId, tenantId: context.tenantId, targetType: "agent", targetId: agentId });
}

export type WorkflowRow = { id: string; name: string; description: string | null; agent_ids: string[]; created_at: string };

export async function listWorkflows(): Promise<WorkflowRow[]> {
  const supabase = await createUserClient();
  const { data, error } = await supabase.from("workflows").select("id, name, description, agent_ids, created_at").order("created_at", { ascending: false });
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not load your workflows.");
  return (data ?? []) as WorkflowRow[];
}

export async function createWorkflow(context: AuthContext, input: { name: string; description: string; agentIds: string[] }): Promise<string> {
  if (input.agentIds.length === 0 || input.agentIds.length > 10) throw new AppError("BAD_REQUEST", "A workflow needs between 1 and 10 agents.");
  const visible = new Set((await listAgents()).map((agent) => agent.id));
  if (!input.agentIds.every((id) => visible.has(id))) throw new AppError("BAD_REQUEST", "One of the chosen agents is not available.");

  // Inserted with the user's session: row-level security checks tenant membership.
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("workflows")
    .insert({ tenant_id: context.tenantId, created_by: context.userId, name: input.name, description: input.description || null, agent_ids: input.agentIds })
    .select("id")
    .single();
  if (error || data === null) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not save the workflow.");
  await recordAudit({ action: "workflow.created", actorUserId: context.userId, tenantId: context.tenantId, targetType: "workflow", targetId: data.id as string });
  return data.id as string;
}

export async function deleteWorkflow(context: AuthContext, workflowId: string): Promise<void> {
  const supabase = await createUserClient();
  const { data, error } = await supabase.from("workflows").delete().eq("id", workflowId).select("id");
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Loopless could not delete the workflow.");
  if ((data ?? []).length === 0) throw new AppError("NOT_FOUND", "That workflow was not found.");
  await recordAudit({ action: "workflow.deleted", actorUserId: context.userId, tenantId: context.tenantId, targetType: "workflow", targetId: workflowId });
}
