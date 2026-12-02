import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { MAX_FILE_BYTES, sanitiseFileName, validateUpload } from "./file/validate.ts";
import { routeModel, type ProviderInfo } from "./model-gateway/router.ts";
import { buildPlan } from "./orchestration/plan.ts";
import { TASK_STATUSES, canStop, canTransition, displayState, isTerminal } from "./task/state-machine.ts";

const encode = (text: string) => new TextEncoder().encode(text);

describe("task state machine", () => {
  it("allows only documented transitions", () => {
    assert.equal(canTransition("awaiting_approval", "queued"), true);
    assert.equal(canTransition("awaiting_approval", "running"), false);
    assert.equal(canTransition("cancellation_requested", "running"), false);
    assert.equal(canTransition("completed", "running"), false);
  });

  it("has a display state for every status and no exits from terminal states", () => {
    for (const status of TASK_STATUSES) {
      assert.ok(displayState(status).label.length > 0);
      if (isTerminal(status)) assert.equal(canStop(status), false);
    }
  });
});

describe("validateUpload", () => {
  it("accepts valid CSV, Markdown and JSON", () => {
    assert.equal(validateUpload("a.csv", encode("x,y\n1,2\n")).ok, true);
    assert.equal(validateUpload("notes.markdown", encode("# Hi")).ok, true);
    assert.equal(validateUpload("d.json", encode('{"a":1}')).ok, true);
  });

  it("rejects unsupported types, binary content, invalid JSON, empty and oversized files", () => {
    assert.equal(validateUpload("photo.png", encode("x")).ok, false);
    assert.equal(validateUpload("a.txt", new Uint8Array([0x68, 0x00, 0x69])).ok, false);
    assert.equal(validateUpload("a.txt", new Uint8Array([0xff, 0xfe, 0xfd])).ok, false);
    assert.equal(validateUpload("d.json", encode("{oops")).ok, false);
    assert.equal(validateUpload("a.txt", new Uint8Array()).ok, false);
    assert.equal(validateUpload("a.txt", new Uint8Array(MAX_FILE_BYTES + 1).fill(97)).ok, false);
  });

  it("strips path traversal from file names", () => {
    assert.equal(sanitiseFileName("../../etc/passwd.csv"), "passwd.csv");
    assert.equal(sanitiseFileName("C:\\Users\\x\\report.csv"), "report.csv");
  });
});

describe("buildPlan", () => {
  const compare = { id: "c", name: "Period comparison", capability: "csv.compare", version: 1, risk: "low" as const, config: {} };

  it("lists the data each step reads", () => {
    const result = buildPlan([compare], [{ id: "1", name: "may.csv", kind: "csv" }, { id: "2", name: "june.csv", kind: "csv" }], 10);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.deepEqual(result.plan.steps[0]?.inputs, ["may.csv", "june.csv"]);
      assert.deepEqual(result.plan.dataAccess, ["Read may.csv", "Read june.csv"]);
      assert.deepEqual(result.plan.externalActions, []);
    }
  });

  it("explains missing inputs instead of planning", () => {
    const result = buildPlan([compare], [{ id: "1", name: "may.csv", kind: "csv" }], 10);
    assert.equal(result.ok, false);
  });
});

describe("routeModel", () => {
  const provider: ProviderInfo = {
    id: "p",
    available: true,
    approvedDataClasses: ["public", "internal"],
    models: [
      { id: "small", providerId: "p", reasoning: 1, contextTokens: 8000, costPerMillionTokensMicros: 100_000, modalities: ["text"] },
      { id: "large", providerId: "p", reasoning: 3, contextTokens: 100000, costPerMillionTokensMicros: 5_000_000, modalities: ["text"] },
    ],
  };
  const base = { reasoning: 1 as const, estimatedTokens: 1000, dataClass: "internal" as const, modality: "text" as const, remainingBudgetMicros: 1_000_000 };

  it("reports that no provider is configured", () => {
    assert.deepEqual(routeModel(base, []), { ok: false, reason: "no_provider_configured" });
  });

  it("picks the cheapest capable model and keeps fallbacks", () => {
    const decision = routeModel(base, [provider]);
    assert.equal(decision.ok && decision.model.id, "small");
    assert.equal(decision.ok && decision.fallbacks[0]?.id, "large");
  });

  it("never routes restricted data to an unapproved provider", () => {
    assert.deepEqual(routeModel({ ...base, dataClass: "restricted" }, [provider]), { ok: false, reason: "data_not_permitted" });
  });

  it("respects reasoning needs and the remaining budget", () => {
    const decision = routeModel({ ...base, reasoning: 3 }, [provider]);
    assert.equal(decision.ok && decision.model.id, "large");
    assert.deepEqual(routeModel({ ...base, reasoning: 3, remainingBudgetMicros: 1 }, [provider]), { ok: false, reason: "budget_exceeded" });
  });
});
