import type { Metadata } from "next";
import Link from "next/link";

import { listAgents, listWorkflows } from "@/modules/agent-registry/service.server";
import { deleteWorkflowAction } from "../actions";
import { WorkflowForm } from "./workflow-form";

export const metadata: Metadata = { title: "Workflows" };

export default async function WorkflowsPage() {
  const [workflows, agents] = await Promise.all([listWorkflows(), listAgents()]);
  const names = new Map(agents.map((agent) => [agent.id, agent.name]));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Workflows</h1>
          <p className="muted">Save a sequence of agents and run it again whenever you need it.</p>
        </div>
      </div>

      {workflows.length === 0 ? (
        <p className="muted">You have no saved workflows yet.</p>
      ) : (
        <ul className="list">
          {workflows.map((workflow) => (
            <li key={workflow.id}>
              <div className="grow">
                <strong>{workflow.name}</strong>
                {workflow.description && (
                  <p className="small" style={{ margin: 0 }}>
                    {workflow.description}
                  </p>
                )}
                <p className="small muted" style={{ margin: 0 }}>
                  {workflow.agent_ids.map((id, index) => `${index + 1}. ${names.get(id) ?? "Unavailable agent"}`).join("  ")}
                </p>
              </div>
              <div className="btn-row">
                <Link className="btn btn-primary" href={`/tasks/new?workflow=${workflow.id}`}>
                  Run {workflow.name}
                </Link>
                <form action={deleteWorkflowAction}>
                  <input type="hidden" name="workflowId" value={workflow.id} />
                  <button type="submit" className="btn btn-danger">
                    Delete
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2>New workflow</h2>
      <div className="panel">
        <WorkflowForm agents={agents.map((agent) => ({ id: agent.id, name: agent.name }))} />
      </div>
      <p className="small muted">
        Scheduled workflows that run on their own are not available yet. Every run is started and approved by you.
      </p>
    </>
  );
}
