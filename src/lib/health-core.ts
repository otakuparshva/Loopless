// Readiness logic with injected dependencies, so it can be tested without a database.

export type CheckState = "ok" | "error" | "not_configured";

export type HealthReport = {
  status: "ok" | "degraded";
  checks: { config: CheckState; database: CheckState };
  time: string;
};

export type HealthDependencies = {
  /** Returns true when required configuration is valid. Must not throw. */
  isConfigured: () => boolean;
  /** Performs one real database read. Rejects when the database cannot be used. */
  probeDatabase: () => Promise<void>;
  now?: () => Date;
};

export async function runHealthChecks(deps: HealthDependencies): Promise<HealthReport> {
  const now = deps.now ?? (() => new Date());

  if (!deps.isConfigured()) {
    return {
      status: "degraded",
      checks: { config: "error", database: "not_configured" },
      time: now().toISOString(),
    };
  }

  let database: CheckState = "ok";
  try {
    await deps.probeDatabase();
  } catch {
    database = "error";
  }

  return {
    status: database === "ok" ? "ok" : "degraded",
    checks: { config: "ok", database },
    time: now().toISOString(),
  };
}
