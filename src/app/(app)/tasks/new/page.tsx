import type { Metadata } from "next";

import { getCapability } from "@/modules/agent-registry/capabilities";
import { listAgents, listWorkflows } from "@/modules/agent-registry/service.server";
import { listFiles } from "@/modules/file/service.server";
import { aiStatus } from "@/modules/model-gateway/router";
import { NewTaskForm } from "./new-task-form";

export const metadata: Metadata = { title: "Create new task" };

export default async function NewTaskPage({ searchParams }: { searchParams: Promise<{ workflow?: string }> }) {
  const [agents, files, workflows, params] = await Promise.all([listAgents(), listFiles(), listWorkflows(), searchParams]);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Create new task</h1>
          <p className="muted">Tell Loopless the outcome you need. It plans the work and asks before anything runs.</p>
        </div>
      </div>
      <NewTaskForm
        agents={agents.map((agent) => ({
          id: agent.id,
          name: agent.name,
          purpose: agent.purpose,
          capability: agent.capability,
          isPrebuilt: agent.tenant_id === null,
          inputHelp: getCapability(agent.capability)?.inputs.help ?? "",
        }))}
        files={files.map((file) => ({ id: file.id, name: file.original_name, kind: file.kind }))}
        workflows={workflows.map((workflow) => ({ id: workflow.id, name: workflow.name, agentIds: workflow.agent_ids }))}
        initialWorkflowId={params.workflow ?? null}
        aiMessage={aiStatus().message}
      />
    </>
  );
}
