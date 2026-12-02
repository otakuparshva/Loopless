"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { FormMessage, SubmitButton } from "@/components/ui";
import { createAgentAction, type AgentFormState } from "../../actions";

export type FieldOption = { value: string; label: string };

export type CapabilityOption = {
  key: string;
  label: string;
  description: string;
  inputHelp: string;
  builder: boolean;
  fields: Array<{ key: string; label: string; help: string; maxLength: number; type: "text" | "textarea" | "select" | "condition"; options: FieldOption[]; required: boolean }>;
  existing: string[];
};

/** A filter: column, comparison and value, sent as one "column|operator|value" setting. */
function ConditionField({ field, operators }: { field: CapabilityOption["fields"][number]; operators: FieldOption[] }) {
  const [column, setColumn] = useState("");
  const [op, setOp] = useState("eq");
  const [value, setValue] = useState("");
  const needsValue = op !== "empty" && op !== "notempty";
  // A value without a column is sent anyway, so the server explains what is missing
  // instead of silently saving the agent without this filter.
  const typedValue = needsValue && value.trim() !== "";
  const combined = column.trim() === "" && !typedValue ? "" : `${column.trim()}|${op}|${needsValue ? value.trim() : ""}`;
  return (
    <fieldset style={{ marginBottom: "var(--space-3)" }}>
      <legend>{field.label}</legend>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "var(--space-2)" }}>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor={`${field.key}-column`}>Column</label>
          <input id={`${field.key}-column`} type="text" maxLength={80} value={column} onChange={(event) => setColumn(event.target.value)} placeholder="For example Status" />
        </div>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor={`${field.key}-op`}>Comparison</label>
          <select id={`${field.key}-op`} value={op} onChange={(event) => setOp(event.target.value)}>
            {operators.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {needsValue && (
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor={`${field.key}-value`}>Value</label>
            <input id={`${field.key}-value`} type="text" maxLength={100} value={value} onChange={(event) => setValue(event.target.value)} placeholder="For example Paid" />
          </div>
        )}
      </div>
      <span className="hint">{field.help}</span>
      <input type="hidden" name={`config.${field.key}`} value={combined} />
    </fieldset>
  );
}

export function CreateAgentForm({ capabilities, operators }: { capabilities: CapabilityOption[]; operators: FieldOption[] }) {
  const [state, action] = useActionState<AgentFormState, FormData>(createAgentAction, null);
  const [capabilityKey, setCapabilityKey] = useState(capabilities[0]?.key ?? "");
  const capability = capabilities.find((option) => option.key === capabilityKey);
  const builders = capabilities.filter((option) => option.builder);
  const presets = capabilities.filter((option) => !option.builder);

  return (
    <form action={action}>
      <FormMessage state={state} />
      {state?.reuse && (
        <p>
          <Link href="/tasks/new">Use {state.reuse.name} in a new task</Link>
        </p>
      )}

      <section className="panel">
        <h2>1. What should the agent do?</h2>
        <div className="field">
          <label htmlFor="capability">Starting point</label>
          <select id="capability" name="capability" value={capabilityKey} onChange={(event) => setCapabilityKey(event.target.value)}>
            <optgroup label="Build your own">
              {builders.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Copy a built-in agent with your own settings">
              {presets.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          </select>
          {capability && (
            <span className="hint">
              {capability.description} {capability.inputHelp}
            </span>
          )}
        </div>
        {capability && capability.existing.length > 0 && (
          <div className="notice notice-info" role="note">
            Existing agents already do this: {capability.existing.join(", ")}. Create a new one only if it needs different settings.
          </div>
        )}
      </section>

      {capability && capability.fields.length > 0 && (
        <section className="panel" key={capability.key}>
          <h2>2. Rules and settings</h2>
          {capability.fields.map((field) =>
            field.type === "condition" ? (
              <ConditionField key={field.key} field={field} operators={operators} />
            ) : field.type === "select" ? (
              <div className="field" key={field.key}>
                <label htmlFor={`config-${field.key}`}>
                  {field.label}
                  {field.required ? "" : " (optional)"}
                </label>
                <select id={`config-${field.key}`} name={`config.${field.key}`} defaultValue={field.required ? (field.options[0]?.value ?? "") : ""} aria-describedby={`config-${field.key}-hint`}>
                  {!field.required && <option value="">Default</option>}
                  {field.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <span id={`config-${field.key}-hint`} className="hint">
                  {field.help}
                </span>
              </div>
            ) : (
              <div className="field" key={field.key}>
                <label htmlFor={`config-${field.key}`}>
                  {field.label}
                  {field.required ? "" : " (optional)"}
                </label>
                <input id={`config-${field.key}`} name={`config.${field.key}`} type="text" maxLength={field.maxLength} required={field.required} aria-describedby={`config-${field.key}-hint`} />
                <span id={`config-${field.key}-hint`} className="hint">
                  {field.help}
                </span>
              </div>
            ),
          )}
          <p className="small muted" style={{ margin: 0 }}>
            Column names must match the header row of the CSV files you will use. Upper or lower case does not matter.
          </p>
        </section>
      )}

      <section className="panel">
        <h2>{capability && capability.fields.length > 0 ? "3." : "2."} Name and purpose</h2>
        <div className="field">
          <label htmlFor="name">Name</label>
          <input id="name" name="name" type="text" required minLength={2} maxLength={80} placeholder="For example Paid revenue by region" />
        </div>
        <div className="field">
          <label htmlFor="purpose">Purpose</label>
          <textarea id="purpose" name="purpose" required minLength={10} maxLength={500} aria-describedby="purpose-hint" style={{ minHeight: 80 }} />
          <span id="purpose-hint" className="hint">
            Describe in business terms what this agent is for. At least 10 characters.
          </span>
        </div>
        {capability && capability.existing.length > 0 && (
          <div className="field">
            <label htmlFor="gapReason">Why do the existing agents not cover this?</label>
            <textarea id="gapReason" name="gapReason" required minLength={10} maxLength={500} aria-describedby="gap-hint" style={{ minHeight: 80 }} />
            <span id="gap-hint" className="hint">
              Loopless records this reason. If an agent with the same settings already exists, Loopless reuses it instead of creating a copy.
            </span>
          </div>
        )}
        <SubmitButton pendingLabel="Checking and saving…">Save agent</SubmitButton>
      </section>
    </form>
  );
}
