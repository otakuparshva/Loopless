// Suggest agents for a task description by keyword overlap and attached file types.
// This is deterministic matching, not AI understanding, and the UI labels it that way.

import { getCapability } from "./capabilities/index.ts";
import type { FileKind } from "./capabilities/types.ts";

export type SuggestibleAgent = { id: string; name: string; purpose: string; capability: string };

export type Suggestion = { agentId: string; score: number; reasons: string[] };

function words(text: string): Set<string> {
  return new Set((text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((word) => word.length > 1));
}

export function suggestAgents(
  description: string,
  fileKinds: FileKind[],
  agents: SuggestibleAgent[],
  limit = 3,
): Suggestion[] {
  const requestWords = words(description);
  const suggestions: Suggestion[] = [];

  for (const agent of agents) {
    const capability = getCapability(agent.capability);
    if (capability === undefined) continue;
    const reasons: string[] = [];
    let score = 0;

    const matched = capability.keywords.filter((keyword) => requestWords.has(keyword));
    if (matched.length > 0) {
      score += matched.length * 2;
      reasons.push(`Your description mentions ${matched.map((word) => `"${word}"`).join(", ")}`);
    }

    if (fileKinds.length > 0) {
      const usable = fileKinds.filter((kind) => capability.inputs.kinds.includes(kind)).length;
      if (usable >= capability.inputs.min && usable <= capability.inputs.max) {
        score += 3;
        reasons.push(`It accepts the ${usable === 1 ? "file" : "files"} you attached`);
      } else if (usable === 0) {
        score -= 5;
      }
    }

    if (score > 0) suggestions.push({ agentId: agent.id, score, reasons });
  }

  return suggestions.sort((a, b) => b.score - a.score).slice(0, limit);
}
