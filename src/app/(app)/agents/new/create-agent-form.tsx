"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { FormMessage, SubmitButton } from "@/components/ui";
import { createAgentAction, type AgentFormState } from "../../actions";

export type CapabilityOption = {
  key: string;
  label: string;
  description: string;
  fields: Array<{ key: string; label: string; help: string; maxLength: number }>;
  existing: string[];
};

export function CreateAgentForm({ capabilities }: { capabilities: CapabilityOption[] }) {
  const [state, action] = useActionState<AgentFormState, FormData>(createAgentAction, null);
  const [capabilityKey, setCapabilityKey] = useState(capabilities[0]?.key ?? "");
  const capability = capabilities.find((option) => option.key === capabilityKey);

  return (
    <form action={action}>
      <FormMessage state={state} />
      {state?.reuse && (
        <p>
          <Link href="/tasks/new">Use {state.reuse.name} in a new task</Link>
        </p>
      )}

      <div className="field">
        <label htmlFor="capability">What should the agent do?</label>
        <select id="capability" name="capability" value={capabilityKey} onChange={(event) => setCapabilityKey(event.target.value)}>
          {capabilities.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>
        {capability && <span className="hint">{capability.description}</span>}
      </div>

      {capability && capability.existing.length > 0 && (
        <div className="notice notice-info" role="note">
          Existing agents already do this: {capability.existing.join(", ")}. Create a new one only if it needs different settings.
        </div>
      )}

      <div className="field">
        <label htmlFor="name">Name</label>
        <input id="name" name="name" type="text" required minLength={2} maxLength={80} />
      </div>
      <div className="field">
        <label htmlFor="purpose">Purpose</label>
        <textarea id="purpose" name="purpose" required minLength={10} maxLength={500} aria-describedby="purpose-hint" />
        <span id="purpose-hint" className="hint">Describe in business terms what this agent is for.</span>
      </div>

      {capability && capability.fields.length > 0 && (
        <fieldset>
          <legend>Settings</legend>
          {capability.fields.map((field) => (
            <div className="field" key={field.key}>
              <label htmlFor={`config-${field.key}`}>{field.label} (optional)</label>
              <input id={`config-${field.key}`} name={`config.${field.key}`} type="text" maxLength={field.maxLength} aria-describedby={`config-${field.key}-hint`} />
              <span id={`config-${field.key}-hint`} className="hint">
                {field.help}
              </span>
            </div>
          ))}
        </fieldset>
      )}

      <div className="field">
        <label htmlFor="gapReason">Why do the existing agents not cover this?</label>
        <textarea id="gapReason" name="gapReason" required minLength={10} maxLength={500} aria-describedby="gap-hint" />
        <span id="gap-hint" className="hint">
          Loopless records this reason. If an agent with the same settings already exists, Loopless reuses it instead of creating a copy.
        </span>
      </div>

      <SubmitButton pendingLabel="Checking and saving…">Save agent</SubmitButton>
    </form>
  );
}
