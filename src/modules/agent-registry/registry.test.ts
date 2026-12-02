import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";

import { checkForDuplicate, slugify, type AgentSummary } from "./dedup.ts";
import { fingerprintFor } from "./fingerprint.ts";
import { suggestAgents } from "./suggest.ts";

const prebuilt: AgentSummary = {
  id: "1",
  name: "Period comparison",
  capability: "csv.compare",
  config: {},
  fingerprint: fingerprintFor("csv.compare", {}),
  isPrebuilt: true,
};

describe("fingerprintFor", () => {
  it("matches the SQL used to seed prebuilt agents", () => {
    const sql = createHash("sha256").update("csv.compare|{}", "utf8").digest("hex");
    assert.equal(fingerprintFor("csv.compare", {}), sql);
  });

  it("ignores key order, whitespace and empty settings", () => {
    assert.equal(
      fingerprintFor("csv.compare", { keyColumn: " sku ", measureColumn: "" }),
      fingerprintFor("csv.compare", { keyColumn: "sku" }),
    );
    assert.notEqual(fingerprintFor("csv.compare", { keyColumn: "sku" }), fingerprintFor("csv.compare", {}));
  });
});

describe("checkForDuplicate", () => {
  it("finds an equivalent agent even when the name differs", () => {
    const result = checkForDuplicate({ capability: "csv.compare", config: { keyColumn: "" } }, [prebuilt]);
    assert.equal(result.outcome, "equivalent");
  });

  it("reports similar agents when only the settings differ", () => {
    const result = checkForDuplicate({ capability: "csv.compare", config: { keyColumn: "sku" } }, [prebuilt]);
    assert.equal(result.outcome, "similar");
  });

  it("reports a new capability", () => {
    assert.equal(checkForDuplicate({ capability: "text.stats", config: {} }, [prebuilt]).outcome, "new");
  });
});

describe("suggestAgents", () => {
  const agents = [
    { id: "cmp", name: "Period comparison", purpose: "", capability: "csv.compare" },
    { id: "sum", name: "Spreadsheet summary", purpose: "", capability: "csv.summary" },
    { id: "doc", name: "Document overview", purpose: "", capability: "text.stats" },
  ];

  it("ranks the comparison agent first for a comparison request with two CSV files", () => {
    const [first] = suggestAgents("Compare May and June sales and explain the changes", ["csv", "csv"], agents);
    assert.equal(first?.agentId, "cmp");
  });

  it("does not suggest agents that cannot read the attached files", () => {
    const suggestions = suggestAgents("summary of my notes", ["md"], agents);
    assert.ok(suggestions.every((suggestion) => suggestion.agentId !== "sum"));
  });
});

describe("slugify", () => {
  it("creates a safe slug", () => {
    assert.equal(slugify("Monthly Sales: SKU compare!"), "monthly-sales-sku-compare");
    assert.match(slugify("é"), /^[a-z0-9-]+$/);
  });
});
