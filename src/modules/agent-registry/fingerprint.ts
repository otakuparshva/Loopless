import { createHash } from "node:crypto";

/** Remove empty values and sort keys so equivalent configurations compare equal. */
export function normaliseConfig(config: Record<string, unknown>): Record<string, string> {
  const output: Record<string, string> = {};
  for (const key of Object.keys(config).sort()) {
    const value = config[key];
    if (typeof value === "string" && value.trim() !== "") output[key] = value.trim();
  }
  return output;
}

/**
 * Identity of what an agent does, independent of its name. Must stay in sync with the
 * SQL in supabase/migrations/20261202000300_seed_prebuilt_agents.sql.
 */
export function fingerprintFor(capability: string, config: Record<string, unknown>): string {
  const canonical = JSON.stringify(normaliseConfig(config));
  return createHash("sha256").update(`${capability}|${canonical}`, "utf8").digest("hex");
}
