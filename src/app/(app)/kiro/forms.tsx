"use client";

import { useActionState, useState, useTransition } from "react";

import { Icon } from "@/components/icons";
import { MentionTextarea } from "@/components/mention-textarea";
import { KIRO_AGENTS } from "@/modules/kiro-agents/catalog";
import { FormMessage, SubmitButton } from "@/components/ui";
import { createKiroJobAction, createPairingCodeAction, type JobFormState, type PairingState } from "./actions";

export function PairingPanel({ origin }: { origin: string }) {
  const [state, setState] = useState<PairingState>(null);
  const [pending, start] = useTransition();

  return (
    <div style={{ marginTop: "var(--space-2)" }}>
      {state?.ok === false && <FormMessage state={state} />}
      {state?.code ? (
        <div role="status">
          <p className="small" style={{ margin: "0 0 var(--space-2)" }}>
            Your connection code (works once, for 10 minutes):
          </p>
          <span className="code-box">{state.code}</span>
          <p className="small" style={{ margin: "var(--space-3) 0 0" }}>
            Run this in the folder with the companion file:
          </p>
          <code className="cmd">{`node loopless-companion.mjs pair ${state.code} --server ${origin}`}</code>
        </div>
      ) : null}
      <button type="button" className="btn btn-sm" disabled={pending} onClick={() => start(async () => setState(await createPairingCodeAction()))}>
        {pending ? "Creating…" : state?.code ? "Create a new code" : "Create connection code"}
      </button>
    </div>
  );
}

export function KiroJobForm({ files }: { files: Array<{ id: string; name: string; kind: string }> }) {
  const [state, action] = useActionState<JobFormState, FormData>(createKiroJobAction, null);
  const [prompt, setPrompt] = useState("");

  return (
    <form action={action}>
      <FormMessage state={state} />
      <div className="composer" style={{ marginBottom: "var(--space-4)" }}>
        <MentionTextarea
          id="kiro-prompt"
          name="prompt"
          label="What should Kiro do? Type @ to choose agents."
          required
          maxLength={4000}
          value={prompt}
          onChange={setPrompt}
          options={KIRO_AGENTS.map((agent) => ({ handle: agent.handle, name: agent.name, description: agent.description, group: agent.category }))}
          placeholder="Type @ to pick agents. For example: @meeting-assistant turn the attached notes into minutes and action items."
        />
        <div className="composer-bar">
          <span className="hint">Kiro works in a separate folder on your computer that contains only the files you choose below.</span>
          <SubmitButton pendingLabel="Sending…" disabled={prompt.trim() === ""}>
            <Icon name="send" size={16} /> Send to my computer
          </SubmitButton>
        </div>
      </div>

      <div className="grid-2">
        <div className="field">
          <label htmlFor="kiro-title">Title (optional)</label>
          <input id="kiro-title" name="title" type="text" maxLength={120} />
        </div>
        <fieldset style={{ margin: 0 }}>
          <legend>What Kiro may do</legend>
          <label className="check">
            <input type="checkbox" name="allowEdits" />
            <span>
              Let Kiro create and change files in the job folder
              <span className="hint" style={{ display: "block" }}>
                Off: Kiro can only read. Commands and web access are always blocked.
              </span>
            </span>
          </label>
        </fieldset>
      </div>

      <fieldset>
        <legend>Files for Kiro</legend>
        {files.length === 0 ? (
          <p className="small muted" style={{ margin: 0 }}>
            You have no uploaded files. Upload them on the Files page if Kiro needs them.
          </p>
        ) : (
          <div style={{ maxHeight: 200, overflowY: "auto" }} role="group" aria-label="Your files" tabIndex={0}>
            {files.map((file) => (
              <label key={file.id} className="check">
                <input type="checkbox" name="fileId" value={file.id} />
                <span>
                  {file.name} <span className="muted small">({file.kind.toUpperCase()})</span>
                </span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
    </form>
  );
}
