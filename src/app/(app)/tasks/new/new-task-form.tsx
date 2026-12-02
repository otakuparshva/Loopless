"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";

import { Icon } from "@/components/icons";
import { Sprite, spriteForCapability } from "@/components/sprites";
import { FormMessage, SubmitButton } from "@/components/ui";
import { describeUpload, uploadEach } from "@/components/upload";
import type { FileKind } from "@/modules/agent-registry/capabilities/types";
import { suggestAgents } from "@/modules/agent-registry/suggest";
import { createTaskAction, type FormState } from "../../actions";
import { TASK_EXAMPLES } from "./examples";

export type ComposerAgent = { id: string; name: string; purpose: string; capability: string; isPrebuilt: boolean; inputHelp: string };
export type ComposerFile = { id: string; name: string; kind: FileKind };
export type ComposerWorkflow = { id: string; name: string; agentIds: string[] };

function move<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  if (item !== undefined) copy.splice(target, 0, item);
  return copy;
}

export function NewTaskForm({
  agents,
  files: initialFiles,
  workflows,
  initialWorkflowId,
  kiro,
}: {
  agents: ComposerAgent[];
  files: ComposerFile[];
  workflows: ComposerWorkflow[];
  initialWorkflowId: string | null;
  kiro: { state: string; label: string; detail: string };
}) {
  const [state, action] = useActionState<FormState, FormData>(createTaskAction, null);
  const initialWorkflow = workflows.find((workflow) => workflow.id === initialWorkflowId) ?? null;
  const [request, setRequest] = useState("");
  const [title, setTitle] = useState("");
  const [files, setFiles] = useState(initialFiles);
  const [fileIds, setFileIds] = useState<string[]>([]);
  const [agentIds, setAgentIds] = useState<string[]>(initialWorkflow?.agentIds ?? []);
  const [workflowId, setWorkflowId] = useState<string | null>(initialWorkflow?.id ?? null);
  const [uploadMessage, setUploadMessage] = useState<FormState>(null);
  const [uploading, startUpload] = useTransition();

  const agentById = useMemo(() => new Map(agents.map((agent) => [agent.id, agent])), [agents]);
  const fileById = useMemo(() => new Map(files.map((file) => [file.id, file])), [files]);
  const selectedKinds = fileIds.map((id) => fileById.get(id)?.kind).filter((kind): kind is FileKind => kind !== undefined);
  const suggestions = useMemo(() => suggestAgents(request, selectedKinds, agents), [request, selectedKinds, agents]);

  const toggleFile = (id: string) => setFileIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  const addAgent = (id: string) => {
    setWorkflowId(null);
    setAgentIds((current) => (current.length >= 10 ? current : [...current, id]));
  };

  const onUpload = (form: FormData) =>
    startUpload(async () => {
      const chosen = form.getAll("files").filter((value): value is File => value instanceof File && value.size > 0);
      if (chosen.length === 0) {
        setUploadMessage({ ok: false, message: "Choose at least one file." });
        return;
      }
      const result = await uploadEach(chosen);
      const added = result.uploaded.map((file) => ({ id: file.id, name: file.original_name, kind: file.kind }));
      setFiles((current) => [...added, ...current]);
      setFileIds((current) => [...current, ...added.map((file) => file.id)]);
      setUploadMessage(describeUpload(result, true));
    });

  // Bring back the request a visitor typed before signing in (see guest-workspace.tsx).
  useEffect(() => {
    const draft = sessionStorage.getItem("loopless:draft");
    if (draft) {
      sessionStorage.removeItem("loopless:draft");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRequest((current) => current || draft);
    }
  }, []);

  const missing = request.trim() === "" ? "Describe what you need done." : agentIds.length === 0 ? "Add at least one agent below to prepare a plan." : null;

  return (
    <>
      <form action={action}>
        <section className="composer-card" aria-labelledby="composer-title">
          <div className="composer-head">
            <Sprite name="frank" size={36} />
            <div>
              <h1 id="composer-title">Delegate a business task</h1>
              <p>Describe the outcome, attach your files and choose the agents. Loopless prepares a plan first. Nothing runs until you approve it.</p>
            </div>
          </div>
          <FormMessage state={state} />
          <div className="composer">
            <label htmlFor="request" className="visually-hidden">
              What do you need done?
            </label>
            <textarea
              id="request"
              name="request"
              required
              maxLength={4000}
              value={request}
              onChange={(event) => setRequest(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && missing === null) event.currentTarget.form?.requestSubmit();
              }}
              placeholder="For example: Compare May and June sales and show which products changed the most."
            />
            <div className="composer-bar">
              <a className="btn btn-sm" href="#upload">
                <Icon name="paperclip" size={15} /> Attach files
              </a>
              <span className="hint">
                {fileIds.length > 0 ? `${fileIds.length} file${fileIds.length === 1 ? "" : "s"} attached · ` : ""}
                {agentIds.length} agent{agentIds.length === 1 ? "" : "s"} chosen · Ctrl + Enter to submit
              </span>
              <SubmitButton pendingLabel="Preparing plan…" disabled={missing !== null}>
                <Icon name="send" size={16} /> Prepare plan
              </SubmitButton>
            </div>
          </div>
          {missing && (
            <p className="small muted" style={{ margin: "var(--space-2) 0 0" }} aria-live="polite">
              {missing}
            </p>
          )}
          <div className="examples">
            <span>Examples:</span>
            {TASK_EXAMPLES.map((example) => (
              <button key={example.label} type="button" className="chip" onClick={() => setRequest(example.text)}>
                {example.label}
              </button>
            ))}
          </div>
        </section>

        <div className={`notice ${kiro.state === "ready" ? "notice-success" : "notice-info"}`} role="note">
          <strong>Local Kiro: {kiro.label}.</strong> {kiro.detail} Built-in agents below run on the Loopless server and match your words to agents by keywords, not AI.{" "}
          <Link href="/kiro">Open Local Kiro</Link>
        </div>

        <div className="grid-2" style={{ alignItems: "start" }}>
          <section className="panel" aria-labelledby="agents-heading" style={{ marginBottom: 0 }}>
            <h2 id="agents-heading">Agents that will do the work</h2>
            {workflows.length > 0 && (
              <div className="field">
                <label htmlFor="workflow">Use a saved workflow</label>
                <select
                  id="workflow"
                  value={workflowId ?? ""}
                  onChange={(event) => {
                    const workflow = workflows.find((candidate) => candidate.id === event.target.value);
                    setWorkflowId(workflow?.id ?? null);
                    setAgentIds(workflow?.agentIds.filter((id) => agentById.has(id)) ?? []);
                  }}
                >
                  <option value="">No workflow</option>
                  {workflows.map((workflow) => (
                    <option key={workflow.id} value={workflow.id}>
                      {workflow.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {workflowId && <input type="hidden" name="workflowId" value={workflowId} />}

            {suggestions.length > 0 && (
              <div style={{ marginBottom: "var(--space-4)" }}>
                <p className="small" style={{ marginBottom: "var(--space-2)" }}>
                  <strong>Suggested</strong> <span className="muted">from the words you used and the files you attached.</span>
                </p>
                <ul className="list">
                  {suggestions.map((suggestion) => {
                    const agent = agentById.get(suggestion.agentId);
                    if (agent === undefined) return null;
                    return (
                      <li key={agent.id}>
                        <Sprite name={spriteForCapability(agent.capability)} size={28} />
                        <div className="grow">
                          <strong>{agent.name}</strong>
                          <div className="small muted">{suggestion.reasons.join(". ")}.</div>
                        </div>
                        <button type="button" className="btn btn-sm" onClick={() => addAgent(agent.id)}>
                          Add {agent.name}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="field">
              <label htmlFor="add-agent">Add any agent</label>
              <select
                id="add-agent"
                value=""
                onChange={(event) => {
                  if (event.target.value) addAgent(event.target.value);
                }}
              >
                <option value="">Choose an agent…</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name}
                    {agent.isPrebuilt ? "" : " (yours)"}
                  </option>
                ))}
              </select>
            </div>

            {agentIds.length === 0 ? (
              <p className="small muted" style={{ margin: 0 }}>
                No agents chosen yet.
              </p>
            ) : (
              <ol className="steps" aria-label="Planned steps">
                {agentIds.map((id, index) => {
                  const agent = agentById.get(id);
                  return (
                    <li key={`${id}-${index}`}>
                      <div className="step-head">
                        <span style={{ display: "flex", gap: "var(--space-2)", alignItems: "center", minWidth: 0 }}>
                          <Sprite name={spriteForCapability(agent?.capability ?? "")} size={24} />
                          <span>
                            <strong>
                              Step {index + 1}: {agent?.name ?? "Unavailable agent"}
                            </strong>
                            <span className="small muted" style={{ display: "block" }}>
                              {agent?.inputHelp}
                            </span>
                          </span>
                        </span>
                        <span className="btn-row">
                          <button
                            type="button"
                            className="btn btn-quiet btn-sm"
                            onClick={() => setAgentIds((current) => move(current, index, -1))}
                            disabled={index === 0}
                            aria-label={`Move step ${index + 1}, ${agent?.name ?? "agent"}, up`}
                          >
                            Move up
                          </button>
                          <button
                            type="button"
                            className="btn btn-quiet btn-sm"
                            aria-label={`Remove step ${index + 1}, ${agent?.name ?? "agent"}`}
                            onClick={() => {
                              setWorkflowId(null);
                              setAgentIds((current) => current.filter((_, position) => position !== index));
                            }}
                          >
                            Remove
                          </button>
                        </span>
                      </div>
                      <input type="hidden" name="agentId" value={id} />
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="panel" aria-labelledby="files-heading" style={{ marginBottom: 0 }}>
            <h2 id="files-heading">Files to use</h2>
            <p className="small muted">Selected files are read in the order shown. For comparisons, choose the earlier period first.</p>
            {files.length === 0 ? (
              <p className="small">You have not uploaded any files yet. Upload them below.</p>
            ) : (
              <div style={{ maxHeight: 220, overflowY: "auto" }} role="group" aria-label="Your files" tabIndex={0}>
                {files.map((file) => (
                  <label key={file.id} className="check">
                    <input type="checkbox" checked={fileIds.includes(file.id)} onChange={() => toggleFile(file.id)} />
                    <span>
                      {file.name} <span className="muted small">({file.kind.toUpperCase()})</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
            {fileIds.length > 0 && (
              <ol className="small" style={{ paddingLeft: "1.25rem" }}>
                {fileIds.map((id, index) => (
                  <li key={id}>
                    {fileById.get(id)?.name}{" "}
                    <button
                      type="button"
                      className="btn btn-quiet btn-sm"
                      onClick={() => setFileIds((current) => move(current, index, -1))}
                      disabled={index === 0}
                      aria-label={`Move ${fileById.get(id)?.name ?? "file"} up`}
                    >
                      Move up
                    </button>
                    <input type="hidden" name="fileId" value={id} />
                  </li>
                ))}
              </ol>
            )}
            <div className="field" style={{ marginTop: "var(--space-4)", marginBottom: 0 }}>
              <label htmlFor="title">Title (optional)</label>
              <input id="title" name="title" type="text" maxLength={120} aria-describedby="title-hint" value={title} onChange={(event) => setTitle(event.target.value)} />
              <span id="title-hint" className="hint">
                If you leave this empty, Loopless uses the start of your description.
              </span>
            </div>
          </section>
        </div>
      </form>

      <form action={onUpload} className="panel" id="upload" style={{ marginTop: "var(--space-6)" }}>
        <h2>Upload files</h2>
        <FormMessage state={uploadMessage} />
        <div className="field">
          <label htmlFor="files">Choose files</label>
          <input id="files" name="files" type="file" multiple accept=".csv,.txt,.md,.markdown,.json,text/csv,text/plain,text/markdown,application/json" aria-describedby="files-hint" />
          <span id="files-hint" className="hint">
            CSV, TXT, Markdown or JSON, up to 4 MB each. PDF, images and audio are not supported yet.
          </span>
        </div>
        <button type="submit" className="btn" disabled={uploading}>
          <Icon name="upload" size={16} /> {uploading ? "Uploading…" : "Upload and attach"}
        </button>
      </form>
    </>
  );
}
