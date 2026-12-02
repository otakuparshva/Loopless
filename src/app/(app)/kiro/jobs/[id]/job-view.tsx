"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";

import { isFinalJobStatus, jobStatusLabel } from "@/modules/desktop-device/status";
import type { KiroJobRow } from "@/modules/desktop-device/service.server";
import { stopKiroJobAction } from "../../actions";

const POLL_MS = 2000;

export function KiroJobView({ initial }: { initial: KiroJobRow }) {
  const [job, setJob] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [stopping, startStop] = useTransition();
  const finished = isFinalJobStatus(job.status);

  useEffect(() => {
    if (finished) return;
    let cancelled = false;
    const timer = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(`/api/kiro-jobs/${initial.id}`, { cache: "no-store" });
        if (!response.ok) return;
        const next = (await response.json()) as KiroJobRow;
        if (!cancelled) setJob(next);
      } catch {
        // Offline for a moment: the next poll tries again. The top bar shows the connection.
      }
    }, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [finished, initial.id]);

  const state = jobStatusLabel(job.status);

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">
            <Link href="/kiro">Local Kiro</Link> / Job
          </p>
          <h1>{job.title}</h1>
          <p className="small muted">Created {new Date(job.created_at).toLocaleString()}</p>
        </div>
      </div>

      <div className="control-bar" role="region" aria-label="Job controls">
        <span className={`badge tone-${state.tone}`} role="status" aria-live="polite">
          {state.label}
          {job.cancel_requested && !finished ? " (stopping…)" : ""}
        </span>
        {!finished && (
          <button
            type="button"
            className="btn btn-stop"
            disabled={stopping || job.cancel_requested}
            onClick={() =>
              startStop(async () => {
                const result = await stopKiroJobAction(job.id);
                setMessage(result.ok ? "Stop requested. Your computer will stop Kiro." : (result.message ?? "Could not stop the job."));
                setJob((current) => ({ ...current, cancel_requested: true }));
              })
            }
          >
            STOP
          </button>
        )}
      </div>
      {message && (
        <div className="notice notice-info" role="status">
          {message}
        </div>
      )}
      {job.status === "awaiting_consent" && (
        <div className="notice notice-warning" role="note">
          Look at the Loopless companion window on your computer and approve or decline this job there.
        </div>
      )}
      {job.error && (
        <div className="notice notice-error" role="alert">
          {job.error}
        </div>
      )}

      <section className="panel" aria-labelledby="request-heading">
        <h2 id="request-heading">Instructions</h2>
        <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{job.prompt}</p>
        <p className="small muted" style={{ margin: "var(--space-3) 0 0" }}>
          {job.file_ids.length} file{job.file_ids.length === 1 ? "" : "s"} attached · {job.allow_edits ? "Kiro may create and change files in the job folder" : "Kiro may only read"}
        </p>
      </section>

      <section className="panel" aria-labelledby="result-heading">
        <h2 id="result-heading">Kiro&apos;s answer</h2>
        {job.output.trim() === "" ? (
          <p className="muted small" style={{ margin: 0 }}>
            {finished ? "Kiro did not return any text." : "Nothing yet. Kiro's answer appears here as it is written."}
          </p>
        ) : (
          // Shown as plain text: Kiro's output is never interpreted as HTML.
          <pre className="output">{job.output}</pre>
        )}
      </section>

      <section className="panel" aria-labelledby="activity-heading">
        <h2 id="activity-heading">What happened</h2>
        {job.activity.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>
            No activity yet.
          </p>
        ) : (
          <ol className="timeline">
            {job.activity.map((item, index) => (
              <li key={`${item.at}-${index}`}>
                <time dateTime={item.at}>{new Date(item.at).toLocaleTimeString()}</time>
                {item.kind === "permission" ? <strong>{item.text}</strong> : item.text}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
