import type { Metadata } from "next";
import Link from "next/link";

import { Sprite, spriteForCapability } from "@/components/sprites";
import { getCapability } from "@/modules/agent-registry/capabilities";
import { describeConfig } from "@/modules/agent-registry/dedup";
import { listAgents } from "@/modules/agent-registry/service.server";
import { KIRO_AGENTS } from "@/modules/kiro-agents/catalog";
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
          <p className="muted">Specialised agents that carry out the steps of your tasks.</p>
        </div>
        <div className="btn-row">
          <Link href="/agents/new" className="btn">
            Create custom agent
          </Link>
          <Link href="/tasks/new" className="btn btn-primary">
            Delegate a task
          </Link>
        </div>
      </div>
      {params.created === "1" && (
        <div className="notice notice-success" role="status">
          Your agent was saved and is ready to use in tasks.
        </div>
      )}

      <section className="hero" aria-labelledby="team-heading">
        <div className="hero-art" aria-hidden="true">
          <Sprite name="ghost" size={56} />
          <Sprite name="skeleton" size={64} />
          <Sprite name="witch" size={56} />
        </div>
        <div>
          <p className="eyebrow">How agents work</p>
          <h2 id="team-heading">One request, a team of specialists</h2>
          <p className="small muted" style={{ margin: 0 }}>
            Each built-in agent does one job exactly and checks its own result. They run on the Loopless server and never guess numbers. For open-ended work, connect{" "}
            <Link href="/kiro">Local Kiro</Link> on your own computer.
          </p>
        </div>
      </section>

      <h2>Provided by Loopless</h2>
      <div className="card-grid">
        {prebuilt.map((agent) => {
          const capability = getCapability(agent.capability);
          return (
            <article key={agent.id} className="card">
              <div className="card-top">
                <span className="avatar">
                  <Sprite name={spriteForCapability(agent.capability)} size={32} />
                </span>
                <div>
                  <p className="eyebrow">{capability?.label ?? agent.capability} · Built in</p>
                  <h3>{agent.name}</h3>
                </div>
                <span className="badge tone-success">Active</span>
              </div>
              <p className="small" style={{ margin: 0 }}>
                {agent.purpose}
              </p>
              <div className="card-foot">
                <span className="small muted">Needs: {capability?.inputs.help ?? "Not available in this version."}</span>
              </div>
            </article>
          );
        })}
      </div>

      <h2>Kiro business team ({KIRO_AGENTS.length} agents)</h2>
      <p className="small muted">
        These agents understand plain-English requests. They run on your own computer through <Link href="/kiro">Local Kiro</Link>. Mention one in a task with @, for example
        @sales-analyst.
      </p>
      <div className="card-grid">
        {KIRO_AGENTS.map((agent) => (
          <article key={agent.handle} className="card">
            <p className="eyebrow">{agent.category} · Kiro</p>
            <h3>{agent.name}</h3>
            <p className="small" style={{ margin: 0 }}>
              {agent.description}
            </p>
            <div className="card-foot">
              <span className="mono">@{agent.handle}</span>
            </div>
          </article>
        ))}
      </div>

      <h2>Your agents</h2>
      {custom.length === 0 ? (
        <div className="panel empty">
          <Sprite name="pumpkin" size={48} />
          <h3>No custom agents yet</h3>
          <p>Create one when you want a built-in agent with your own settings, such as a fixed column to compare.</p>
          <Link href="/agents/new" className="btn btn-primary">
            Create custom agent
          </Link>
        </div>
      ) : (
        <div className="card-grid">
          {custom.map((agent) => (
            <article key={agent.id} className="card">
              <div className="card-top">
                <span className="avatar">
                  <Sprite name={spriteForCapability(agent.capability)} size={32} />
                </span>
                <div>
                  <p className="eyebrow">Based on {getCapability(agent.capability)?.label ?? agent.capability} · Private</p>
                  <h3>{agent.name}</h3>
                </div>
              </div>
              <p className="small" style={{ margin: 0 }}>
                {agent.purpose}
              </p>
              <p className="small muted" style={{ margin: 0 }}>
                Settings: {describeConfig(agent.config)}.
              </p>
              {agent.gap_reason && (
                <p className="small muted" style={{ margin: 0 }}>
                  Why it was created: {agent.gap_reason}
                </p>
              )}
              <div className="card-foot">
                <form action={archiveAgentAction}>
                  <input type="hidden" name="agentId" value={agent.id} />
                  <button type="submit" className="btn btn-danger btn-sm">
                    Archive {agent.name}
                  </button>
                </form>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
