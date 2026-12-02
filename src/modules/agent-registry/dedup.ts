// No-duplicate-agent rule (agent.md section 3.1): compare what agents do, not their names.

import { fingerprintFor, normaliseConfig } from "./fingerprint.ts";

export type AgentSummary = {
  id: string;
  name: string;
  capability: string;
  config: Record<string, unknown>;
  fingerprint: string;
  isPrebuilt: boolean;
};

export type DuplicateCheck =
  | { outcome: "equivalent"; existing: AgentSummary }
  | { outcome: "similar"; similar: AgentSummary[] }
  | { outcome: "new" };

/**
 * equivalent: an agent with the same capability and the same settings exists. Reuse it.
 * similar: agents with the same capability but different settings exist. Creation is allowed
 *   only with a recorded reason for the gap.
 * new: no agent offers this capability.
 */
export function checkForDuplicate(
  candidate: { capability: string; config: Record<string, unknown> },
  available: AgentSummary[],
): DuplicateCheck {
  const fingerprint = fingerprintFor(candidate.capability, candidate.config);
  const equivalent = available.find((agent) => agent.fingerprint === fingerprint);
  if (equivalent !== undefined) return { outcome: "equivalent", existing: equivalent };
  const similar = available.filter((agent) => agent.capability === candidate.capability);
  if (similar.length > 0) return { outcome: "similar", similar };
  return { outcome: "new" };
}

export function describeConfig(config: Record<string, unknown>): string {
  const entries = Object.entries(normaliseConfig(config));
  if (entries.length === 0) return "Default settings";
  return entries.map(([key, value]) => `${key}: ${value}`).join(", ");
}

export function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  return base.length >= 2 ? base : `agent-${base}`.slice(0, 50);
}
