import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { runHealthChecks } from "./health-core.ts";

const fixedNow = () => new Date("2026-01-01T00:00:00.000Z");

describe("runHealthChecks", () => {
  it("is degraded and skips the database when configuration is invalid", async () => {
    let probed = false;
    const report = await runHealthChecks({
      isConfigured: () => false,
      probeDatabase: async () => {
        probed = true;
      },
      now: fixedNow,
    });
    assert.equal(report.status, "degraded");
    assert.deepEqual(report.checks, { config: "error", database: "not_configured" });
    assert.equal(probed, false);
  });

  it("is ok when configuration is valid and the database probe succeeds", async () => {
    const report = await runHealthChecks({
      isConfigured: () => true,
      probeDatabase: async () => {},
      now: fixedNow,
    });
    assert.equal(report.status, "ok");
    assert.deepEqual(report.checks, { config: "ok", database: "ok" });
    assert.equal(report.time, "2026-01-01T00:00:00.000Z");
  });

  it("is degraded when the database probe fails, without exposing the failure", async () => {
    const report = await runHealthChecks({
      isConfigured: () => true,
      probeDatabase: async () => {
        throw new Error("connection refused at 10.0.0.5");
      },
      now: fixedNow,
    });
    assert.equal(report.status, "degraded");
    assert.deepEqual(report.checks, { config: "ok", database: "error" });
    assert.ok(!JSON.stringify(report).includes("10.0.0.5"));
  });
});
