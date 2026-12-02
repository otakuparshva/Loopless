// Build and validate an execution plan before anything runs (agent.md lifecycle steps 4 to 6).

import { getCapability } from "../agent-registry/capabilities/index.ts";
import type { FileKind } from "../agent-registry/capabilities/types.ts";

export type PlanAgent = {
  id: string;
  name: string;
  capability: string;
  version: number;
  risk: "low" | "medium" | "high";
  config: Record<string, string>;
};

export type PlanFile = { id: string; name: string; kind: FileKind };

export type PlanStep = {
  position: number;
  agentId: string;
  agentName: string;
  agentVersion: number;
  capability: string;
  action: string;
  inputs: string[];
};

export type Plan = {
  steps: PlanStep[];
  /** Every piece of data the plan will read. Shown to the user before approval. */
  dataAccess: string[];
  /** What the plan will produce. */
  outputs: string[];
  /** Side effects outside Loopless. Deterministic agents have none. */
  externalActions: string[];
  highestRisk: "low" | "medium" | "high";
};

export type PlanResult = { ok: true; plan: Plan } | { ok: false; problems: string[] };

const RISK_ORDER = { low: 0, medium: 1, high: 2 } as const;

/** Files a step receives: attached files whose type the capability accepts, in attachment order. */
export function filesForCapability<T extends { kind: FileKind }>(capabilityKey: string, files: T[]): T[] {
  const capability = getCapability(capabilityKey);
  if (capability === undefined) return [];
  return files.filter((file) => capability.inputs.kinds.includes(file.kind)).slice(0, capability.inputs.max);
}

export function buildPlan(agents: PlanAgent[], files: PlanFile[], maxSteps: number): PlanResult {
  const problems: string[] = [];
  if (agents.length === 0) problems.push("Choose at least one agent.");
  if (agents.length > maxSteps) problems.push(`A task can have at most ${maxSteps} steps.`);

  const steps: PlanStep[] = [];
  let highestRisk: Plan["highestRisk"] = "low";

  agents.forEach((agent, position) => {
    const capability = getCapability(agent.capability);
    if (capability === undefined) {
      problems.push(`"${agent.name}" uses a capability this version of Loopless cannot run.`);
      return;
    }
    const usable = filesForCapability(agent.capability, files);
    if (usable.length < capability.inputs.min) {
      problems.push(`"${agent.name}" needs input: ${capability.inputs.help}`);
    }
    if (RISK_ORDER[agent.risk] > RISK_ORDER[highestRisk]) highestRisk = agent.risk;
    steps.push({
      position,
      agentId: agent.id,
      agentName: agent.name,
      agentVersion: agent.version,
      capability: agent.capability,
      action: capability.description,
      inputs: usable.map((file) => file.name),
    });
  });

  if (problems.length > 0) return { ok: false, problems };

  const used = new Set(steps.flatMap((step) => step.inputs));
  return {
    ok: true,
    plan: {
      steps,
      dataAccess: files.filter((file) => used.has(file.name)).map((file) => `Read ${file.name}`),
      outputs: steps.map((step) => `Report from ${step.agentName}`),
      externalActions: [],
      highestRisk,
    },
  };
}
