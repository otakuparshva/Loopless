"use client";

import { useActionState, useState } from "react";

import { FormMessage, SubmitButton } from "@/components/ui";
import { createWorkflowAction, type FormState } from "../actions";

export function WorkflowForm({ agents }: { agents: Array<{ id: string; name: string }> }) {
  const [state, action] = useActionState<FormState, FormData>(createWorkflowAction, null);
  const [count, setCount] = useState(2);

  return (
    <form action={action}>
      <FormMessage state={state} />
      <div className="field">
        <label htmlFor="wf-name">Name</label>
        <input id="wf-name" name="name" type="text" required minLength={2} maxLength={80} />
      </div>
      <div className="field">
        <label htmlFor="wf-description">Description (optional)</label>
        <input id="wf-description" name="description" type="text" maxLength={500} />
      </div>
      <fieldset>
        <legend>Steps, in order</legend>
        {Array.from({ length: count }, (_, index) => (
          <div className="field" key={index}>
            <label htmlFor={`wf-step-${index}`}>Step {index + 1}</label>
            <select id={`wf-step-${index}`} name="step" defaultValue="">
              <option value="">{index === 0 ? "Choose an agent…" : "No step"}</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>
          </div>
        ))}
        {count < 10 && (
          <button type="button" className="btn" onClick={() => setCount((value) => value + 1)}>
            Add another step
          </button>
        )}
      </fieldset>
      <SubmitButton pendingLabel="Saving…">Save workflow</SubmitButton>
    </form>
  );
}
