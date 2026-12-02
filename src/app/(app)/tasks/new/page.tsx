import type { Metadata } from "next";

import { getCapability } from "@/modules/agent-registry/capabilities";
import { listAgents, listWorkflows } from "@/modules/agent-registry/service.server";
import { getKiroConnection } from "@/modules/desktop-device/service.server";
import { listFiles } from "@/modules/file/service.server";
import { NewTaskForm } from "./new-task-form";

export const metadata: Metadata = { title: "New task" };

export default async function NewTaskPage({ searchParams }: { searchParams: Promise<{ workflow?: string }> }) {
  const [agents, files, workflows, params, kiro] = await Promise.all([listAgents(), listFiles(), listWorkflows(), searchParams, getKiroConnection()]);
  return (
    <NewTaskForm
      agents={agents.map((agent) => ({
        id: agent.id,
        slug: agent.slug,
        name: agent.name,
        purpose: agent.purpose,
        capability: agent.capability,
        isPrebuilt: agent.tenant_id === null,
        inputHelp: getCapability(agent.capability)?.inputs.help ?? "",
      }))}
      files={files.map((file) => ({ id: file.id, name: file.original_name, kind: file.kind }))}
      workflows={workflows.map((workflow) => ({ id: workflow.id, name: workflow.name, agentIds: workflow.agent_ids }))}
      initialWorkflowId={params.workflow ?? null}
      kiro={{ state: kiro.state, label: kiro.label, detail: kiro.detail }}
    />
  );
}
