// Task state machine (architecture.md section 5). The backend validates every transition.

export const TASK_STATUSES = [
  "created",
  "understanding",
  "needs_clarification",
  "planning",
  "awaiting_approval",
  "queued",
  "running",
  "paused",
  "cancellation_requested",
  "cancelled",
  "completed",
  "completed_with_warnings",
  "failed",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

const TRANSITIONS: Record<TaskStatus, readonly TaskStatus[]> = {
  created: ["understanding", "planning", "cancelled", "failed"],
  understanding: ["needs_clarification", "planning", "cancelled", "failed"],
  needs_clarification: ["understanding", "planning", "cancelled"],
  planning: ["awaiting_approval", "queued", "cancelled", "failed"],
  awaiting_approval: ["queued", "cancelled"],
  queued: ["running", "paused", "cancellation_requested", "cancelled"],
  running: ["running", "paused", "cancellation_requested", "completed", "completed_with_warnings", "failed"],
  paused: ["queued", "cancellation_requested", "cancelled"],
  cancellation_requested: ["cancelled"],
  cancelled: [],
  completed: [],
  completed_with_warnings: [],
  failed: [],
};

export function isTaskStatus(value: string): value is TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(value);
}

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function isTerminal(status: TaskStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

/** States in which STOP is meaningful and must be offered to the user. */
export function canStop(status: TaskStatus): boolean {
  return ["awaiting_approval", "queued", "running", "paused"].includes(status);
}

export function canPause(status: TaskStatus): boolean {
  return status === "queued" || status === "running";
}

export function canResume(status: TaskStatus): boolean {
  return status === "paused";
}

/** No new step may start unless the task is in one of these states. */
export function mayStartWork(status: TaskStatus): boolean {
  return status === "queued" || status === "running";
}

/** The ten user-facing states in design system.md section 3.2. */
export type DisplayState = {
  label: string;
  tone: "neutral" | "active" | "attention" | "success" | "warning" | "danger";
  description: string;
};

export function displayState(status: TaskStatus): DisplayState {
  switch (status) {
    case "created":
      return { label: "Ready", tone: "neutral", description: "The task has been created." };
    case "understanding":
      return { label: "Understanding", tone: "active", description: "Loopless is reading your request." };
    case "needs_clarification":
      return { label: "Needs your input", tone: "attention", description: "Loopless needs more information." };
    case "planning":
      return { label: "Planning", tone: "active", description: "Loopless is preparing a plan." };
    case "awaiting_approval":
      return { label: "Waiting for your approval", tone: "attention", description: "Review the plan before anything runs." };
    case "queued":
      return { label: "Starting", tone: "active", description: "The approved plan is about to run." };
    case "running":
      return { label: "Running", tone: "active", description: "Agents are working on the plan." };
    case "paused":
      return { label: "Paused", tone: "attention", description: "No new steps will start until you resume." };
    case "cancellation_requested":
      return { label: "Stopping", tone: "warning", description: "Loopless is stopping this task." };
    case "cancelled":
      return { label: "Stopped", tone: "neutral", description: "This task was stopped." };
    case "completed":
      return { label: "Completed", tone: "success", description: "All steps finished and passed their checks." };
    case "completed_with_warnings":
      return { label: "Completed with warnings", tone: "warning", description: "The task finished, but some checks or steps need your attention." };
    case "failed":
      return { label: "Failed", tone: "danger", description: "The task could not be completed." };
  }
}
