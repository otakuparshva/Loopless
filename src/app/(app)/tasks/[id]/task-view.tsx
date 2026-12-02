"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import { ReportView } from "@/components/report-view";
import { StatusBadge } from "@/components/ui";
import type { Plan } from "@/modules/orchestration/plan";
import { canPause, canResume, canStop, displayState, isTerminal } from "@/modules/task/state-machine";
import type { ApprovalRow, EventRow, StepRow, TaskRow } from "@/modules/task/service.server";
import { taskControlAction } from "../../actions";

type Detail = { task: TaskRow; steps: StepRow[]; events: EventRow[]; approval: ApprovalRow | null };

const STEP_LABEL: Record<StepRow["status"], string> = {
  pending: "Waiting",
  running: "Working",
  succeeded: "Done",
  failed: "Failed",
  cancelled: "Stopped",
  skipped: "Not run",
};

function isPlan(value: TaskRow["plan"]): value is Plan {
  return Array.isArray((value as Plan).steps);
}

function time(value: string): string {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function TaskView({ initial }: { initial: Detail }) {
  const [detail, setDetail] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const advancing = useRef(false);
  const { task } = detail;
  const state = displayState(task.status);
  const plan = isPlan(task.plan) ? task.plan : null;

  const refresh = useCallback(async () => {
    const response = await fetch(`/api/tasks/${task.id}`, { cache: "no-store" });
    if (response.ok) setDetail((await response.json()) as Detail);
  }, [task.id]);

  // Drive approved work forward. The server re-checks approval and STOP on every call.
  // Poll quickly while work is in progress, slowly while waiting for the user, and not at
  // all in a hidden tab.
  const working = task.status === "queued" || task.status === "running" || task.status === "cancellation_requested";
  useEffect(() => {
    if (isTerminal(task.status)) return;
    let cancelled = false;
    const tick = async () => {
      if (cancelled || document.hidden) return;
      if (working && !advancing.current) {
        advancing.current = true;
        try {
          const response = await fetch(`/api/tasks/${task.id}/advance`, { method: "POST", cache: "no-store" });
          if (!response.ok) {
            const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
            setMessage(body?.error?.message ?? "Loopless could not continue this task.");
          }
        } finally {
          advancing.current = false;
        }
      }
      await refresh();
    };
    const timer = setInterval(() => void tick(), working ? 1500 : 10_000);
    void tick();
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [task.status, task.id, refresh, working]);

  const statusRef = useRef<HTMLDivElement>(null);
  const control = (action: "approve" | "reject" | "stop" | "pause" | "resume") =>
    startTransition(async () => {
      setMessage(null);
      try {
        const result = await taskControlAction(task.id, action);
        if (!result.ok) setMessage(result.message);
      } catch {
        setMessage("Loopless could not reach the server. Check your connection and try again.");
      }
      await refresh();
      // The button that was pressed may no longer exist, so keep focus on the task status.
      statusRef.current?.focus();
    });

  const stepsByPosition = new Map(detail.steps.map((step) => [step.position, step]));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{task.title}</h1>
          <p className="muted">{task.request}</p>
        </div>
      </div>

      <section className="control-bar" aria-label="Task controls">
        <div role="status" aria-live="polite" ref={statusRef} tabIndex={-1}>
          <StatusBadge state={state} /> <span className="small">{state.description}</span>
        </div>
        <div className="btn-row">
          {canPause(task.status) && (
            <button type="button" className="btn" onClick={() => control("pause")} disabled={pending}>
              Pause
            </button>
          )}
          {canResume(task.status) && (
            <button type="button" className="btn" onClick={() => control("resume")} disabled={pending}>
              Resume
            </button>
          )}
          {canStop(task.status) && (
            <button type="button" className="btn btn-stop" onClick={() => control("stop")} disabled={pending}>
              STOP
            </button>
          )}
        </div>
      </section>

      {message && (
        <div className="notice notice-error" role="alert">
          {message}
        </div>
      )}
      {task.failure_reason && (task.status === "failed" || task.status === "completed_with_warnings") && (
        <div className="notice notice-error" role="alert">
          {task.failure_reason}
        </div>
      )}
      {task.status === "cancelled" && (
        <div className="notice notice-info">
          This task was stopped. Steps marked Done had already finished. Steps marked Stopped or Not run did not produce results.
          Loopless agents only read your files, so nothing outside Loopless was changed.
        </div>
      )}

      {plan && (
        <section aria-labelledby="plan-heading" className="panel">
          <h2 id="plan-heading" style={{ marginTop: 0 }}>
            Plan
          </h2>
          <dl className="kv">
            <dt>Data it will read</dt>
            <dd>{plan.dataAccess.length > 0 ? plan.dataAccess.join(", ") : "No files"}</dd>
            <dt>What it will produce</dt>
            <dd>{plan.outputs.join(", ")}</dd>
            <dt>Actions outside Loopless</dt>
            <dd>{plan.externalActions.length > 0 ? plan.externalActions.join(", ") : "None. Nothing is sent, published, deleted or paid for."}</dd>
          </dl>

          <ol className="steps" style={{ marginTop: "var(--space-4)" }}>
            {plan.steps.map((planned) => {
              const step = stepsByPosition.get(planned.position);
              return (
                <li key={planned.position}>
                  <div className="step-head">
                    <strong>
                      Step {planned.position + 1}: {planned.agentName}
                    </strong>
                    {step && <span className={`badge tone-${step.status === "succeeded" ? "success" : step.status === "failed" ? "danger" : step.status === "running" ? "active" : "neutral"}`}>{STEP_LABEL[step.status]}</span>}
                  </div>
                  <div className="small muted">
                    {planned.action} Reads: {planned.inputs.join(", ") || "nothing"}.
                  </div>
                  {step?.error && <p className="small" style={{ marginTop: "var(--space-2)" }}>{step.error}</p>}
                </li>
              );
            })}
          </ol>

          {task.status === "awaiting_approval" && (
            <div className="btn-row">
              <button type="button" className="btn btn-primary" onClick={() => control("approve")} disabled={pending}>
                Approve and run
              </button>
              <button type="button" className="btn" onClick={() => control("reject")} disabled={pending}>
                Reject plan
              </button>
              {detail.approval && <span className="small muted">This request expires on {new Date(detail.approval.expires_at).toLocaleDateString()}.</span>}
            </div>
          )}
        </section>
      )}

      {detail.steps.some((step) => step.status === "succeeded" && step.output) && (
        <section aria-labelledby="results-heading">
          <h2 id="results-heading">Results</h2>
          {detail.steps
            .filter((step) => step.status === "succeeded" && step.output)
            .map((step) => (
              <article key={step.id} className="panel">
                <div className="page-head" style={{ marginBottom: "var(--space-3)" }}>
                  <h3 style={{ margin: 0 }}>Step {step.position + 1} report</h3>
                  <a className="btn" href={`/api/tasks/${task.id}/steps/${step.id}/report`} download>
                    Download report
                  </a>
                </div>
                {step.output && <ReportView result={step.output} />}
              </article>
            ))}
        </section>
      )}

      <section aria-labelledby="activity-heading">
        <h2 id="activity-heading">Activity</h2>
        <ol className="timeline" role="log" aria-live="polite" aria-label="Task activity">
          {detail.events.map((event) => (
            <li key={event.id}>
              <time dateTime={event.created_at}>{time(event.created_at)}</time>
              {event.message}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
