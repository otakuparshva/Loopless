"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { GoogleButton } from "@/components/google-button";
import { Icon, type IconName } from "@/components/icons";
import { Shell, type Theme } from "@/components/shell";
import { Sprite, spriteForCapability } from "@/components/sprites";
import { CAPABILITIES } from "@/modules/agent-registry/capabilities";
import { TASK_EXAMPLES } from "./(app)/tasks/new/examples";

export const DRAFT_KEY = "loopless:draft";

const NAV: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/tasks", label: "History", icon: "history" },
  { href: "/kiro", label: "Local Kiro", icon: "sparkle" },
  { href: "/workflows", label: "Workflows", icon: "workflow" },
  { href: "/agents", label: "Agents", icon: "bot" },
  { href: "/files", label: "Files", icon: "file" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

function signInHref(next: string): string {
  return `/sign-in?next=${encodeURIComponent(next)}`;
}

/**
 * The workspace a signed-out visitor sees first. It shows what Loopless does without
 * loading any data. Anything that needs an account asks the visitor to sign in, and the
 * task they typed is kept for after sign-in.
 */
export function GuestWorkspace({ configured, theme, sessionCheckFailed = false }: { configured: boolean; theme: Theme; sessionCheckFailed?: boolean }) {
  const [request, setRequest] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const askToSignIn = () => {
    if (request.trim() !== "") sessionStorage.setItem(DRAFT_KEY, request.trim().slice(0, 4000));
    dialogRef.current?.showModal();
  };

  return (
    <Shell
      theme={theme}
      brandHref="/"
      topActions={
        <Link className="btn btn-primary btn-sm" href={signInHref("/tasks/new")}>
          Sign in
        </Link>
      }
      nav={
        <nav className="nav" aria-label="Main">
          <Link href="/" aria-current="page">
            <Icon name="plusCircle" />
            New Task
          </Link>
          {NAV.map((item) => (
            <Link key={item.href} href={signInHref(item.href)}>
              <Icon name={item.icon} />
              {item.label}
            </Link>
          ))}
        </nav>
      }
      footer={
        <div className="account">
          <span>
            <strong>Guest workspace</strong>
            <span className="muted">Sign in to save your work</span>
          </span>
        </div>
      }
    >
      <section className="composer-card" aria-labelledby="composer-title">
        <div className="composer-head">
          <Sprite name={theme === "dark" ? "frank" : "human"} size={36} />
          <div>
            <h1 id="composer-title">Delegate a business task</h1>
            <p>Tell Loopless the outcome you need. It plans the work, shows you the plan and asks before anything runs.</p>
          </div>
        </div>
        <div className="composer">
          <label htmlFor="guest-request" className="visually-hidden">
            What do you need done?
          </label>
          <textarea
            id="guest-request"
            maxLength={4000}
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) askToSignIn();
            }}
            placeholder="For example: Compare May and June sales and show which products changed the most."
          />
          <div className="composer-bar">
            <button type="button" className="btn btn-sm" onClick={askToSignIn}>
              <Icon name="paperclip" size={15} /> Attach files
            </button>
            <span className="hint">CSV, TXT, Markdown or JSON, up to 4 MB each</span>
            <button type="button" className="btn btn-primary" onClick={askToSignIn}>
              <Icon name="send" size={16} /> Prepare plan
            </button>
          </div>
        </div>
        <div className="examples">
          <span>Examples:</span>
          {TASK_EXAMPLES.map((example) => (
            <button key={example.label} type="button" className="chip" onClick={() => setRequest(example.text)}>
              {example.label}
            </button>
          ))}
        </div>
      </section>

      {sessionCheckFailed && (
        <div className="notice notice-warning" role="status">
          Loopless could not check whether you are signed in just now. If you were signed in, you still are. <Link href="/tasks/new">Open your workspace</Link>
        </div>
      )}

      <div className="notice notice-info" role="note">
        You can look around without an account. Sign in when you are ready to run a task. Your files and tasks stay private to you.
      </div>

      <section className="panel" aria-labelledby="how-heading">
        <h2 id="how-heading">How Loopless works</h2>
        <ol className="howto">
          <li>
            <strong>Describe the outcome</strong> and attach CSV, text, Markdown or JSON files.
          </li>
          <li>
            <strong>Review the plan.</strong> Loopless shows which agents will do each step. Nothing runs until you approve it, and STOP is always available.
          </li>
          <li>
            <strong>Get checked results</strong> you can read on screen or download as a report.
          </li>
        </ol>
        <div className="btn-row" style={{ marginTop: "var(--space-4)" }}>
          <Link className="btn btn-primary" href="/sign-up">
            Create a free account
          </Link>
          <Link className="btn" href={signInHref("/tasks/new")}>
            Sign in
          </Link>
        </div>
      </section>

      <h2>Agents on the team</h2>
      <div className="card-grid">
        {CAPABILITIES.map((capability) => (
          <article key={capability.key} className="card">
            <div className="card-top">
              <span className="avatar">
                <Sprite name={spriteForCapability(capability.key)} size={32} />
              </span>
              <div>
                <p className="eyebrow">Built in · runs on the Loopless server</p>
                <h3>{capability.label}</h3>
              </div>
            </div>
            <p className="small" style={{ margin: 0 }}>
              {capability.description}
            </p>
            <p className="small muted" style={{ margin: 0 }}>
              Needs: {capability.inputs.help}
            </p>
          </article>
        ))}
        <article className="card">
          <div className="card-top">
            <span className="avatar">
              <Sprite name="pumpkin" size={32} />
            </span>
            <div>
              <p className="eyebrow">Optional · runs on your computer</p>
              <h3>Local Kiro</h3>
            </div>
          </div>
          <p className="small" style={{ margin: 0 }}>
            Connect Kiro CLI on your own computer to hand free-form work to Kiro. You approve each task on your computer before it starts.
          </p>
        </article>
      </div>
      <p className="small muted">
        <Link href="/privacy">How Loopless handles your data</Link>
      </p>

      <dialog ref={dialogRef} aria-labelledby="signin-dialog-title" className="auth-card">
        <h2 id="signin-dialog-title" style={{ marginTop: 0 }}>
          Sign in to run this task
        </h2>
        <p className="muted">
          {request.trim() !== "" ? "Your request is saved and will be waiting for you after you sign in." : "Sign in or create a free account to continue."}
        </p>
        {configured ? (
          <>
            <GoogleButton next="/tasks/new" />
            <p className="small muted" style={{ textAlign: "center", margin: "var(--space-4) 0" }}>
              or use your email
            </p>
            <div style={{ display: "grid", gap: "var(--space-2)" }}>
              <Link className="btn btn-primary" href={signInHref("/tasks/new")}>
                Sign in with email
              </Link>
              <Link className="btn" href="/sign-up">
                Create an account
              </Link>
            </div>
          </>
        ) : (
          <div className="notice notice-error" role="alert">
            Loopless is not connected to its database yet, so sign-in is unavailable.
          </div>
        )}
        <form method="dialog" style={{ marginTop: "var(--space-4)" }}>
          <button type="submit" className="btn btn-quiet">
            Keep looking around
          </button>
        </form>
      </dialog>
    </Shell>
  );
}
