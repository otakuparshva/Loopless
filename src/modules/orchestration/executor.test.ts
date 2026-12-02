import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { TaskStatus } from "../task/state-machine.ts";
import {
  advance,
  decideFinalStatus,
  type ExecStep,
  type ExecutorDeps,
  type StepOutcome,
  type StepRecordSummary,
} from "./executor.ts";

type Harness = {
  deps: ExecutorDeps;
  state: {
    status: TaskStatus;
    cancelRequested: boolean;
    steps: Array<ExecStep & { status: StepRecordSummary["status"]; outcome?: StepOutcome; startedAt?: string }>;
    events: string[];
    finished?: string;
    capabilityCalls: number;
  };
};

const CSV = { name: "a.csv", kind: "csv" as const, text: "item,amount\nx,1\ny,2\n" };

function harness(options: {
  status?: TaskStatus;
  steps?: number;
  cancelAfterClaim?: boolean;
  cancelDuringRun?: boolean;
  budget?: number;
  claimFails?: boolean;
  capability?: string;
  loadFails?: boolean;
}): Harness {
  const state: Harness["state"] = {
    status: options.status ?? "queued",
    cancelRequested: false,
    steps: Array.from({ length: options.steps ?? 1 }, (_, position) => ({
      id: `s${position}`,
      position,
      capability: options.capability ?? "csv.summary",
      agentName: `Agent ${position}`,
      config: {},
      status: "pending" as const,
    })),
    events: [],
    capabilityCalls: 0,
  };

  const deps: ExecutorDeps = {
    getTask: async () => ({
      status: state.status,
      cancelRequested: state.cancelRequested,
      stepsStarted: state.steps.filter((step) => step.status !== "pending").length,
      stepBudget: options.budget ?? 10,
    }),
    markRunning: async () => {
      state.status = "running";
    },
    nextPendingStep: async () => state.steps.find((step) => step.status === "pending") ?? null,
    claimStep: async (id) => {
      if (options.claimFails) return false;
      const step = state.steps.find((candidate) => candidate.id === id);
      if (step === undefined || step.status !== "pending") return false;
      step.status = "running";
      if (options.cancelAfterClaim) state.cancelRequested = true;
      return true;
    },
    loadInputs: async () => {
      state.capabilityCalls += 1;
      if (options.cancelDuringRun) {
        state.cancelRequested = true;
        state.status = "cancellation_requested";
      }
      return [CSV];
    },
    saveStepOutcome: async (id, outcome) => {
      if (state.cancelRequested || state.status !== "running") return "rejected_late";
      const step = state.steps.find((candidate) => candidate.id === id);
      if (step) {
        step.status = outcome.status;
        step.outcome = outcome;
      }
      return "saved";
    },
    markStepCancelled: async (id) => {
      const step = state.steps.find((candidate) => candidate.id === id);
      if (step) step.status = "cancelled";
    },
    confirmCancelled: async () => {
      state.status = "cancelled";
      for (const step of state.steps) if (step.status === "pending" || step.status === "running") step.status = "cancelled";
    },
    finishTask: async (status) => {
      state.status = status;
      state.finished = status;
      for (const step of state.steps) if (step.status === "pending") step.status = "skipped";
    },
    listStepSummaries: async () =>
      state.steps.map((step) => ({
        id: step.id,
        startedAt: step.startedAt ?? null,
        status: step.status,
        failedChecks: step.outcome?.status === "succeeded" ? step.outcome.result.checks.filter((check) => !check.passed).length : 0,
        warnings: step.outcome?.status === "succeeded" ? step.outcome.result.warnings.length : 0,
      })),
    failAbandonedStep: async (id) => {
      const step = state.steps.find((candidate) => candidate.id === id);
      if (step) step.status = "failed";
    },
    event: async (kind) => {
      state.events.push(kind);
    },
    recordUsage: async () => {},
  };
  if (options.loadFails) {
    deps.loadInputs = async () => {
      state.capabilityCalls += 1;
      throw new Error("storage unavailable");
    };
  }
  return { deps, state };
}

describe("advance", () => {
  it("runs steps in order and finishes the task", async () => {
    const { deps, state } = harness({ steps: 2 });
    assert.equal(await advance(deps), "ran_step");
    assert.equal(await advance(deps), "ran_step");
    assert.equal(await advance(deps), "finished");
    assert.equal(state.finished, "completed");
    assert.deepEqual(state.steps.map((step) => step.status), ["succeeded", "succeeded"]);
  });

  it("does not start any step when the task is awaiting approval", async () => {
    const { deps, state } = harness({ status: "awaiting_approval" });
    assert.equal(await advance(deps), "not_runnable");
    assert.equal(state.capabilityCalls, 0);
  });

  it("confirms cancellation without running anything after STOP", async () => {
    const { deps, state } = harness({ status: "cancellation_requested", steps: 2 });
    assert.equal(await advance(deps), "cancelled");
    assert.equal(state.status, "cancelled");
    assert.equal(state.capabilityCalls, 0);
    assert.ok(state.steps.every((step) => step.status === "cancelled"));
  });

  it("re-checks STOP after claiming a step and does not run it", async () => {
    const { deps, state } = harness({ cancelAfterClaim: true });
    assert.equal(await advance(deps), "cancelled");
    assert.equal(state.capabilityCalls, 0);
    assert.equal(state.steps[0]?.status, "cancelled");
  });

  it("discards a result that arrives after STOP and does not continue", async () => {
    const { deps, state } = harness({ cancelDuringRun: true, steps: 2 });
    assert.equal(await advance(deps), "cancelled");
    assert.equal(state.steps[0]?.outcome, undefined);
    assert.equal(state.steps[1]?.status, "cancelled");
    assert.ok(state.events.includes("step.discarded"));
    assert.equal(await advance(deps), "not_runnable");
  });

  it("stops when the step budget is used up", async () => {
    const { deps, state } = harness({ steps: 3, budget: 1 });
    assert.equal(await advance(deps), "ran_step");
    assert.equal(await advance(deps), "finished");
    assert.equal(state.finished, "failed");
    assert.equal(state.steps[2]?.status, "skipped");
  });

  it("fails the task and skips remaining steps when a step fails", async () => {
    const { deps, state } = harness({ steps: 2, capability: "csv.compare" });
    assert.equal(await advance(deps), "finished");
    assert.equal(state.finished, "failed");
    assert.equal(state.steps[1]?.status, "skipped");
  });

  it("does not finish the task while another worker's step is still running", async () => {
    const { deps, state } = harness({ status: "running", steps: 1 });
    const step = state.steps[0];
    if (step) {
      step.status = "running";
      step.startedAt = new Date().toISOString();
    }
    assert.equal(await advance(deps), "busy");
    assert.equal(state.finished, undefined);
    assert.equal(state.steps[0]?.status, "running");
  });

  it("fails an abandoned step instead of finishing without it", async () => {
    const { deps, state } = harness({ status: "running", steps: 2 });
    const step = state.steps[0];
    if (step) {
      step.status = "running";
      step.startedAt = new Date(Date.now() - 10 * 60_000).toISOString();
    }
    assert.equal(await advance(deps), "finished");
    assert.equal(state.finished, "failed");
    assert.equal(state.steps[0]?.status, "failed");
    assert.equal(state.steps[1]?.status, "skipped");
    assert.ok(state.events.includes("step.abandoned"));
  });

  it("fails the step when its input files cannot be loaded", async () => {
    const { deps, state } = harness({ loadFails: true });
    assert.equal(await advance(deps), "finished");
    assert.equal(state.finished, "failed");
    assert.equal(state.steps[0]?.status, "failed");
  });

  it("reports busy when another worker already claimed the step", async () => {
    const { deps } = harness({ claimFails: true });
    assert.equal(await advance(deps), "busy");
  });
});

describe("decideFinalStatus", () => {
  it("prefers failed, then warnings, then completed", () => {
    const step = (status: StepRecordSummary["status"], failedChecks = 0): StepRecordSummary => ({ id: status, status, startedAt: null, failedChecks, warnings: 0 });
    assert.equal(decideFinalStatus([step("succeeded")]), "completed");
    assert.equal(decideFinalStatus([step("succeeded", 1)]), "completed_with_warnings");
    assert.equal(decideFinalStatus([step("succeeded"), step("failed")]), "failed");
  });
});
