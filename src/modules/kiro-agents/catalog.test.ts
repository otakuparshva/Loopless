import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { KIRO_AGENTS, agentBriefing, mentionedHandles, mentionedKiroAgents } from "./catalog.ts";

describe("Kiro business agents", () => {
  it("has 30 agents with unique, valid handles and safety rules", () => {
    assert.equal(KIRO_AGENTS.length, 30);
    assert.equal(new Set(KIRO_AGENTS.map((agent) => agent.handle)).size, 30);
    for (const agent of KIRO_AGENTS) {
      assert.match(agent.handle, /^[a-z0-9][a-z0-9-]+$/);
      assert.ok(agent.instructions.includes("Do not invent"), agent.handle);
    }
  });

  it("does not reuse the handles of the built-in agents", () => {
    for (const builtIn of ["spreadsheet-summary", "sales-comparison", "document-overview", "json-inspector"]) {
      assert.equal(KIRO_AGENTS.some((agent) => agent.handle === builtIn), false);
    }
  });

  it("finds @mentions in order, once each, and ignores email addresses", () => {
    assert.deepEqual(mentionedHandles("@Sales-Analyst and @copywriter, then @sales-analyst again; mail me at a@b.com"), ["sales-analyst", "copywriter"]);
    assert.deepEqual(mentionedKiroAgents("@sales-analyst @unknown-agent").map((agent) => agent.handle), ["sales-analyst"]);
  });

  it("briefs one agent directly and several as a team", () => {
    const [one, two] = mentionedKiroAgents("@bookkeeper @report-writer");
    assert.ok(one && two);
    assert.equal(agentBriefing([one]), one.instructions);
    assert.match(agentBriefing([one, two]), /team of Loopless agents[\s\S]*@bookkeeper[\s\S]*@report-writer/);
    assert.equal(agentBriefing([]), "");
  });
});
