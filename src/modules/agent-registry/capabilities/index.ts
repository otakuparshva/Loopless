import { csvCompare } from "./csv-compare.ts";
import { csvRules } from "./csv-rules.ts";
import { csvSummary } from "./csv-summary.ts";
import { jsonInspect } from "./json-inspect.ts";
import { textStats } from "./text-stats.ts";
import type { Capability } from "./types.ts";

export const CAPABILITIES: readonly Capability[] = [csvSummary, csvCompare, textStats, jsonInspect, csvRules];

export function getCapability(key: string): Capability | undefined {
  return CAPABILITIES.find((capability) => capability.key === key);
}

export * from "./types.ts";
