"use client";

import { useActionState, useMemo, useState, useTransition } from "react";

import { FormMessage, SubmitButton } from "@/components/ui";
import { describeUpload, uploadEach } from "@/components/upload";
import type { FileKind } from "@/modules/agent-registry/capabilities/types";
import { suggestAgents } from "@/modules/agent-registry/suggest";
import { createTaskAction, type FormState } from "../../actions";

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
  aiMessage,
}: {
  agents: ComposerAgent[];
  files: ComposerFile[];
  workflows: ComposerWorkflow[];
  initialWorkflowId: string | null;
  aiMessage: string;
}) {
  const [state, action] = useActionState<FormState, FormData>(createTaskAction, null);
  const initialWorkflow = workflows.find((workflow) => workflow.id === initialWorkflowId) ?? null;
  const [request, setRequest] = useState("");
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
  const [title, setTitle] = useState("");
  const missing = agentIds.length === 0 ? "Add at least one agent to prepare a plan." : request.trim() === "" ? "Describe what you need done to prepare a plan." : null;

  return (
    <>
      <div className="notice notice-info" role="note">
        {aiMessage} Describe the outcome, attach your files and choose which agents should carry out the work.
      </div>

      <form action={action}>
        <FormMessage state={state} />
        <div className="field">
          <label htmlFor="request">What do you need done?</label>
          <textarea
            id="request"
            name="request"
            required
            maxLength={4000}
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            placeholder="For example: Compare May and June sales and show which products changed the most."
          />
        </div>
        <div className="field">
          <label htmlFor="title">Title (optional)</label>
          <input id="title" name="title" type="text" maxLength={120} aria-describedby="title-hint" value={title} onChange={(event) => setTitle(event.target.value)} />
          <span id="title-hint" className="hint">If you leave this empty, Loopless uses the start of your description.</span>
        </div>

        <fieldset>
          <legend>Files to use</legend>
          <p className="small muted">Selected files are read in the order shown. For comparisons, choose the earlier period first.</p>
          {files.length === 0 ? (
            <p className="small">You have not uploaded any files yet. Upload them below.</p>
          ) : (
            <div style={{ maxHeight: 240, overflowY: "auto" }} role="group" aria-label="Your files" tabIndex={0}>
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
            <ol className="small">
              {fileIds.map((id, index) => (
                <li key={id}>
                  {fileById.get(id)?.name}{" "}
                  <button
                    type="button"
                    className="btn btn-quiet small"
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
        </fieldset>

        <fieldset>
          <legend>Agents that will do the work</legend>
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
            <div>
              <p className="small">
                <strong>Suggested agents.</strong> <span className="muted">Matched from the words you used and the files you attached. This is not AI.</span>
              </p>
              <ul className="list">
                {suggestions.map((suggestion) => {
                  const agent = agentById.get(suggestion.agentId);
                  if (agent === undefined) return null;
                  return (
                    <li key={agent.id}>
                      <div className="grow">
                        <strong>{agent.name}</strong>
                        <div className="small muted">{suggestion.reasons.join(". ")}.</div>
                      </div>
                      <button type="button" className="btn" onClick={() => addAgent(agent.id)}>
                        Add {agent.name}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="field" style={{ marginTop: "var(--space-4)" }}>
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
            <p className="small">No agents chosen yet.</p>
          ) : (
            <ol className="steps" aria-label="Planned steps">
              {agentIds.map((id, index) => {
                const agent = agentById.get(id);
                return (
                  <li key={`${id}-${index}`}>
                    <div className="step-head">
                      <span>
                        <strong>
                          Step {index + 1}: {agent?.name ?? "Unavailable agent"}
                        </strong>
                        <span className="small muted"> {agent?.inputHelp}</span>
                      </span>
                      <span className="btn-row">
                        <button
                          type="button"
                          className="btn btn-quiet"
                          onClick={() => setAgentIds((current) => move(current, index, -1))}
                          disabled={index === 0}
                          aria-label={`Move step ${index + 1}, ${agent?.name ?? "agent"}, up`}
                        >
                          Move up
                        </button>
                        <button
                          type="button"
                          className="btn btn-quiet"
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
        </fieldset>

        <p className="small muted">Loopless prepares a plan first. Nothing runs until you review and approve it.</p>
        <SubmitButton pendingLabel="Preparing plan…" disabled={missing !== null}>
          Prepare plan
        </SubmitButton>
        {missing && (
          <p className="small muted" style={{ marginTop: "var(--space-2)" }} aria-live="polite">
            {missing}
          </p>
        )}
      </form>

      <h2>Upload files</h2>
      <form action={onUpload} className="panel">
        <FormMessage state={uploadMessage} />
        <div className="field">
          <label htmlFor="files">Choose files</label>
          <input id="files" name="files" type="file" multiple accept=".csv,.txt,.md,.markdown,.json,text/csv,text/plain,text/markdown,application/json" aria-describedby="files-hint" />
          <span id="files-hint" className="hint">CSV, TXT, Markdown or JSON, up to 4 MB each. PDF, images and audio are not supported yet.</span>
        </div>
        <button type="submit" className="btn" disabled={uploading}>
          {uploading ? "Uploading…" : "Upload and attach"}
        </button>
      </form>
    </>
  );
}
