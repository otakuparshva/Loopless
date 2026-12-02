import type { Metadata } from "next";
import Link from "next/link";

import { getCapability } from "@/modules/agent-registry/capabilities";
import { describeConfig } from "@/modules/agent-registry/dedup";
import { listAgents } from "@/modules/agent-registry/service.server";
import { archiveAgentAction } from "../actions";

export const metadata: Metadata = { title: "Agents" };

export default async function AgentsPage({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const [agents, params] = await Promise.all([listAgents(), searchParams]);
  const prebuilt = agents.filter((agent) => agent.tenant_id === null);
  const custom = agents.filter((agent) => agent.tenant_id !== null);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Agents</h1>
          <p className="muted">Specialised agents that carry out steps of your tasks.</p>
        </div>
        <Link href="/agents/new" className="btn btn-primary">
          Create custom agent
        </Link>
      </div>
      {params.created === "1" && (
        <div className="notice notice-success" role="status">
          Your agent was saved and is ready to use in tasks.
        </div>
      )}

      <h2>Provided by Loopless</h2>
      <ul className="list">
        {prebuilt.map((agent) => {
          const capability = getCapability(agent.capability);
          return (
            <li key={agent.id}>
              <div className="grow">
                <strong>{agent.name}</strong>
                <p className="small" style={{ margin: 0 }}>
                  {agent.purpose}
                </p>
                <p className="small muted" style={{ margin: 0 }}>
                  Needs: {capability?.inputs.help ?? "Not available in this version."}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <h2>Your agents</h2>
      {custom.length === 0 ? (
        <p className="muted">You have not created any agents. Create one when an agent needs settings the built-in ones do not have.</p>
      ) : (
        <ul className="list">
          {custom.map((agent) => (
            <li key={agent.id}>
              <div className="grow">
                <strong>{agent.name}</strong>
                <p className="small" style={{ margin: 0 }}>
                  {agent.purpose}
                </p>
                <p className="small muted" style={{ margin: 0 }}>
                  Based on {getCapability(agent.capability)?.label ?? agent.capability}. Settings: {describeConfig(agent.config)}.
                </p>
                {agent.gap_reason && (
                  <p className="small muted" style={{ margin: 0 }}>
                    Why it was created: {agent.gap_reason}
                  </p>
                )}
              </div>
              <form action={archiveAgentAction}>
                <input type="hidden" name="agentId" value={agent.id} />
                <button type="submit" className="btn btn-danger">
                  Archive {agent.name}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
