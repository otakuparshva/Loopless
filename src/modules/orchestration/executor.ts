// Central orchestrator step execution (agent.md sections 4, 6 and 12).
//
// Work runs one bounded step per call so it fits inside time-limited server functions and
// survives restarts: all state lives in the database. Storage is injected so the rules can
// be tested without a database.
//
// STOP guarantees enforced here:
//  * No step starts unless the task is queued or running.
//  * Cancellation is re-checked after a step is claimed and before it runs.
//  * A step result is saved only if the task is still running and not cancelled. A result
//    that arrives after STOP is discarded and never continues execution.

import { getCapability } from "../agent-registry/capabilities/index.ts";
import {
  CapabilityInputError,
  type CapabilityResult,
  type InputFile,
} from "../agent-registry/capabilities/types.ts";
import { isTerminal, mayStartWork, type TaskStatus } from "../task/state-machine.ts";
import { filesForCapability } from "./plan.ts";

export type ExecTask = {
  status: TaskStatus;
  cancelRequested: boolean;
  stepsStarted: number;
  stepBudget: number;
};

export type ExecStep = {
  id: string;
  position: number;
  capability: string;
  agentName: string;
  config: Record<string, string>;
};

export type StepOutcome =
  | { status: "succeeded"; result: CapabilityResult }
  | { status: "failed"; error: string };

export type StepRecordSummary = {
  id: string;
  status: "pending" | "running" | "succeeded" | "failed" | "cancelled" | "skipped";
  startedAt: string | null;
  failedChecks: number;
  warnings: number;
};

/** A step running longer than this is treated as abandoned by a crashed or timed-out worker. */
export const STALE_STEP_MS = 120_000;

export type ExecutorDeps = {
  getTask: () => Promise<ExecTask>;
  markRunning: () => Promise<void>;
  nextPendingStep: () => Promise<ExecStep | null>;
  /** Atomically move a step from pending to running. False if another worker took it. */
  claimStep: (stepId: string) => Promise<boolean>;
  loadInputs: () => Promise<InputFile[]>;
  /** Save only if the task is still running and not cancelled. */
  saveStepOutcome: (stepId: string, outcome: StepOutcome) => Promise<"saved" | "rejected_late">;
  markStepCancelled: (stepId: string) => Promise<void>;
  /** Move the task to cancelled and mark every unfinished step cancelled. */
  confirmCancelled: () => Promise<void>;
  /** Move the task to a terminal status and skip unfinished steps. */
  finishTask: (status: "completed" | "completed_with_warnings" | "failed", failureReason?: string) => Promise<void>;
  listStepSummaries: () => Promise<StepRecordSummary[]>;
  /** Mark a step that stopped responding as failed. */
  failAbandonedStep: (stepId: string) => Promise<void>;
  event: (kind: string, message: string, data?: Record<string, unknown>) => Promise<void>;
  recordUsage: () => Promise<void>;
};

export type AdvanceOutcome = "ran_step" | "finished" | "cancelled" | "not_runnable" | "busy";

export function decideFinalStatus(steps: StepRecordSummary[]): "completed" | "completed_with_warnings" | "failed" {
  if (steps.some((step) => step.status === "failed")) return "failed";
  if (steps.some((step) => step.failedChecks > 0 || step.warnings > 0)) return "completed_with_warnings";
  return "completed";
}

export function runCapability(step: ExecStep, files: InputFile[]): StepOutcome {
  const capability = getCapability(step.capability);
  if (capability === undefined) {
    return { status: "failed", error: "This agent's capability is not available." };
  }
  try {
    const inputs = filesForCapability(step.capability, files);
    return { status: "succeeded", result: capability.run(inputs, step.config) };
  } catch (error) {
    if (error instanceof CapabilityInputError) return { status: "failed", error: error.message };
    return { status: "failed", error: "The agent stopped because of an unexpected problem." };
  }
}

export async function advance(deps: ExecutorDeps): Promise<AdvanceOutcome> {
  const task = await deps.getTask();

  // Finished and stopped tasks never run again, even though the STOP marker stays recorded.
  if (isTerminal(task.status)) return "not_runnable";

  if (task.status === "cancellation_requested" || task.cancelRequested) {
    await deps.confirmCancelled();
    await deps.event("task.cancelled", "The task was stopped. No further steps will run.");
    return "cancelled";
  }
  if (!mayStartWork(task.status)) return "not_runnable";

  // Steps run strictly one at a time. If another worker holds a step, wait for it. If that
  // worker died, fail the step visibly instead of skipping it or finishing without it.
  const summaries = await deps.listStepSummaries();
  const running = summaries.filter((summary) => summary.status === "running");
  if (running.length > 0) {
    const now = Date.now();
    const active = running.some((summary) => summary.startedAt !== null && now - Date.parse(summary.startedAt) < STALE_STEP_MS);
    if (active) return "busy";
    for (const summary of running) await deps.failAbandonedStep(summary.id);
    await deps.finishTask("failed", "A step stopped responding and was abandoned.");
    await deps.event("step.abandoned", "A step stopped responding. The task was stopped so it does not finish without it.");
    return "finished";
  }

  if (task.status === "queued") await deps.markRunning();

  const step = await deps.nextPendingStep();
  if (step === null) {
    const final = decideFinalStatus(summaries);
    await deps.finishTask(final, final === "failed" ? "One or more steps failed." : undefined);
    await deps.event("task.finished", final === "completed" ? "All steps finished and passed their checks." : "The task finished with problems that need your attention.");
    return "finished";
  }

  if (task.stepsStarted >= task.stepBudget) {
    await deps.finishTask("failed", "The task reached its step limit.");
    await deps.event("task.budget_exceeded", "The task reached its step limit and was stopped.");
    return "finished";
  }

  if (!(await deps.claimStep(step.id))) return "busy";

  const afterClaim = await deps.getTask();
  if (afterClaim.cancelRequested || afterClaim.status === "cancellation_requested") {
    await deps.markStepCancelled(step.id);
    await deps.confirmCancelled();
    await deps.event("task.cancelled", "The task was stopped before the next step began.");
    return "cancelled";
  }

  await deps.event("step.started", `${step.agentName} started.`, { position: step.position });
  await deps.recordUsage();
  let outcome: StepOutcome;
  try {
    outcome = runCapability(step, await deps.loadInputs());
  } catch {
    // Missing or unreadable input must fail the step, never leave it running.
    outcome = { status: "failed", error: "One of the files for this step is no longer available or could not be read." };
  }

  const saved = await deps.saveStepOutcome(step.id, outcome);
  if (saved === "rejected_late") {
    await deps.markStepCancelled(step.id);
    await deps.confirmCancelled();
    await deps.event("step.discarded", `${step.agentName} finished after the task was stopped. Its result was discarded.`, { position: step.position });
    return "cancelled";
  }

  if (outcome.status === "failed") {
    await deps.event("step.failed", `${step.agentName} could not finish: ${outcome.error}`, { position: step.position });
    await deps.finishTask("failed", outcome.error);
    return "finished";
  }

  const failedChecks = outcome.result.checks.filter((check) => !check.passed).length;
  await deps.event(
    "step.succeeded",
    failedChecks === 0 ? `${step.agentName} finished. All checks passed.` : `${step.agentName} finished. ${failedChecks} check(s) did not pass.`,
    { position: step.position },
  );
  return "ran_step";
}
