import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { csvRules, parseCondition } from "./csv-rules.ts";
import { getCapability } from "./index.ts";

const SALES = {
  name: "sales.csv",
  kind: "csv" as const,
  text: "Region,Status,Amount\nNorth,Paid,100\nNorth,Paid,\"1,250.50\"\nSouth,Paid,40\nSouth,Open,999\nWest,paid,10\nEast,Paid,\n",
};

describe("csv.rules", () => {
  it("is registered so new agents can use it", () => {
    assert.equal(getCapability("csv.rules")?.builder, true);
  });

  it("totals a column per group for rows that match a filter, largest first", () => {
    const result = csvRules.run([SALES], { filter1: "Status|eq|paid", groupBy: "Region", calculation: "sum", measure: "Amount" });
    const groups = result.data.groups as Array<{ name: string; rows: number; value: number }>;
    assert.deepEqual(
      groups.map((group) => [group.name, group.rows, group.value]),
      [
        ["North", 2, 1350.5],
        ["South", 1, 40],
        ["West", 1, 10],
        ["East", 1, 0],
      ],
    );
    assert.ok(result.checks.every((check) => check.passed), JSON.stringify(result.checks));
    assert.ok(result.warnings.some((warning) => warning.includes("1 matching rows have no number")));
  });

  it("counts matching rows without grouping", () => {
    const result = csvRules.run([SALES], { filter1: "Amount|gt|50" });
    assert.equal(result.data.result, 3);
  });

  it("combines several filters", () => {
    const result = csvRules.run([SALES], { filter1: "Region|eq|south", filter2: "Status|ne|open", calculation: "sum", measure: "Amount" });
    assert.equal(result.data.result, 40);
  });

  it("names the available columns when a column does not exist", () => {
    assert.throws(() => csvRules.run([SALES], { filter1: "Country|eq|UK" }), /no column called "Country".*Region, Status, Amount/);
  });

  it("rejects incomplete or invalid rules before an agent is saved", () => {
    assert.match(csvRules.validateConfig?.({ calculation: "sum" }) ?? "", /number column/);
    assert.match(csvRules.validateConfig?.({ calculation: "count" }) ?? "", /at least one filter/);
    assert.match(csvRules.validateConfig?.({ filter1: "Amount|gt|lots" }) ?? "", /must be a number/);
    assert.match(csvRules.validateConfig?.({ filter1: "Status|eq|Paid", limit: "5000" }) ?? "", /1 to 1000/);
    assert.equal(csvRules.validateConfig?.({ filter1: "Status|eq|Paid" }), null);
  });

  it("parses filters", () => {
    assert.deepEqual(parseCondition("Status|eq|Paid"), { column: "Status", op: "eq", value: "Paid" });
    assert.deepEqual(parseCondition("Notes|empty|"), { column: "Notes", op: "empty", value: "" });
    assert.equal(parseCondition(""), null);
    assert.equal(typeof parseCondition("Status|like|x"), "string");
  });
});
