import "server-only";

import { loadServerConfig } from "./env.server.ts";
import { runHealthChecks, type HealthReport } from "./health-core.ts";
import { logger } from "./logging.server.ts";
import { createAdminClient } from "./supabase/admin.server.ts";

const CACHE_TTL_MS = 10_000;
let cache: { report: HealthReport; expiresAt: number } | undefined;

async function probeDatabase(): Promise<void> {
  const { error } = await createAdminClient()
    .from("system_status")
    .select("key")
    .limit(1);
  if (error) {
    // Log the Supabase error code only. The message may describe internal structure.
    logger.warn("database readiness probe failed", { code: error.code });
    throw new Error("database probe failed");
  }
}

/**
 * Report readiness. The result is cached briefly so that repeated public calls
 * cannot be used to generate unbounded database traffic.
 */
export async function getHealthReport(): Promise<HealthReport> {
  const nowMs = Date.now();
  if (cache !== undefined && cache.expiresAt > nowMs) {
    return cache.report;
  }
  const report = await runHealthChecks({
    isConfigured: () => loadServerConfig().ok,
    probeDatabase,
  });
  cache = { report, expiresAt: nowMs + CACHE_TTL_MS };
  return report;
}
