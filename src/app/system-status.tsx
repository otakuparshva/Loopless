"use client";

import { useCallback, useEffect, useState } from "react";

type CheckState = "ok" | "error" | "not_configured";

type HealthReport = {
  status: "ok" | "degraded";
  checks: { config: CheckState; database: CheckState };
  time: string;
};

type ViewState =
  | { kind: "loading" }
  | { kind: "report"; report: HealthReport }
  | { kind: "unreachable" };

const CHECK_LABEL: Record<CheckState, string> = {
  ok: "Working",
  error: "Problem detected",
  not_configured: "Not set up",
};

function isHealthReport(value: unknown): value is HealthReport {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as { status?: unknown; checks?: unknown };
  return (
    (candidate.status === "ok" || candidate.status === "degraded") &&
    typeof candidate.checks === "object" &&
    candidate.checks !== null
  );
}

export function SystemStatus() {
  const [view, setView] = useState<ViewState>({ kind: "loading" });

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      // The endpoint answers 503 with a valid report when a dependency is down,
      // so the body is read for any status code.
      const response = await fetch("/api/health", { cache: "no-store" });
      const body: unknown = await response.json();
      setView(isHealthReport(body) ? { kind: "report", report: body } : { kind: "unreachable" });
    } catch {
      setView({ kind: "unreachable" });
    }
  }, []);

  useEffect(() => {
    // Initial fetch on mount. State is set after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return (
    <section aria-labelledby="status-heading">
      <h3 id="status-heading">Service checks</h3>
      <div role="status" aria-live="polite">
        {view.kind === "loading" && <p>Checking the service…</p>}
        {view.kind === "unreachable" && (
          <p>Loopless could not reach its own service. Try again in a moment.</p>
        )}
        {view.kind === "report" && (
          <>
            <p>
              Overall:{" "}
              <strong>
                {view.report.status === "ok" ? "Everything is working" : "Some checks need attention"}
              </strong>
            </p>
            <ul>
              <li>Configuration: {CHECK_LABEL[view.report.checks.config]}</li>
              <li>Database: {CHECK_LABEL[view.report.checks.database]}</li>
            </ul>
          </>
        )}
      </div>
      <button type="button" onClick={() => void load()} disabled={view.kind === "loading"}>
        Check again
      </button>
    </section>
  );
}
