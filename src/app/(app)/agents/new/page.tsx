import type { Metadata } from "next";

import { CAPABILITIES } from "@/modules/agent-registry/capabilities";
import { OPERATORS } from "@/modules/agent-registry/capabilities/csv-rules";
import { listAgents } from "@/modules/agent-registry/service.server";
import { CreateAgentForm } from "./create-agent-form";

export const metadata: Metadata = { title: "Create agent" };

export default async function NewAgentPage() {
  const agents = await listAgents();
  // Building blocks first, so a new agent starts from rules the user chooses.
  const ordered = [...CAPABILITIES].sort((a, b) => Number(Boolean(b.builder)) - Number(Boolean(a.builder)));
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Create an agent</h1>
          <p className="muted">Build a new agent from your own rules, or copy a built-in agent with different settings. Your agents are private to your workspace.</p>
        </div>
      </div>
      <div className="notice notice-info" role="note">
        Agents built here follow exactly the rules you set, so their results are repeatable and checked. For open-ended work described in your own words, use Local Kiro.
      </div>
      <CreateAgentForm
        operators={OPERATORS.map((item) => ({ value: item.value, label: item.label }))}
        capabilities={ordered.map((capability) => ({
          key: capability.key,
          label: capability.label,
          description: capability.description,
          inputHelp: capability.inputs.help,
          builder: Boolean(capability.builder),
          fields: capability.configFields.map((field) => ({
            key: field.key,
            label: field.label,
            help: field.help,
            maxLength: field.maxLength,
            type: field.type ?? "text",
            options: field.options ?? [],
            required: Boolean(field.required),
          })),
          existing: agents.filter((agent) => agent.capability === capability.key).map((agent) => agent.name),
        }))}
      />
    </>
  );
}
