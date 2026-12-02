import type { Metadata } from "next";

import { CAPABILITIES } from "@/modules/agent-registry/capabilities";
import { listAgents } from "@/modules/agent-registry/service.server";
import { aiStatus } from "@/modules/model-gateway/router";
import { CreateAgentForm } from "./create-agent-form";

export const metadata: Metadata = { title: "Create custom agent" };

export default async function NewAgentPage() {
  const agents = await listAgents();
  const ai = aiStatus();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Create custom agent</h1>
          <p className="muted">A custom agent reuses one of Loopless&apos;s capabilities with your own settings.</p>
        </div>
      </div>
      {!ai.connected && (
        <div className="notice notice-info" role="note">
          Creating agents from a free-form description needs an AI model, and none is connected. You can create agents from the
          capabilities below.
        </div>
      )}
      <CreateAgentForm
        capabilities={CAPABILITIES.map((capability) => ({
          key: capability.key,
          label: capability.label,
          description: capability.description,
          fields: capability.configFields,
          existing: agents.filter((agent) => agent.capability === capability.key).map((agent) => agent.name),
        }))}
      />
    </>
  );
}
