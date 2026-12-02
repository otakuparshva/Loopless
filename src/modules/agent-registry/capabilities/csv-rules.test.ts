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
        // No numbers in this group: shown as n/a, never as a misleading 0, and sorted last.
        ["East", 1, null],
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

  it("handles 200,000 rows in one group quickly, and lowest/highest without overflowing", () => {
    const rows = Array.from({ length: 200_000 }, (_, i) => `North,${i}`).join("\n");
    const big = { name: "big.csv", kind: "csv" as const, text: `Region,Amount\n${rows}\n` };
    const started = Date.now();
    const max = csvRules.run([big], { groupBy: "Region", calculation: "max", measure: "Amount" });
    const min = csvRules.run([big], { filter1: "Amount|gte|0", calculation: "min", measure: "Amount" });
    assert.equal((max.data.groups as Array<{ value: number }>)[0]?.value, 199_999);
    assert.equal(min.data.result, 0);
    assert.ok(Date.now() - started < 5000, `took ${Date.now() - started} ms`);
  });

  it("shows n/a instead of 0 when no numbers match", () => {
    const result = csvRules.run([SALES], { filter1: "Region|eq|Nowhere", calculation: "average", measure: "Amount" });
    assert.equal(result.data.result, null);
    assert.ok(result.warnings.some((warning) => warning.includes("No rows matched")));
  });

  it("compares numbers by value", () => {
    const result = csvRules.run([SALES], { filter1: "Amount|eq|1250.50" });
    assert.equal(result.data.result, 1);
  });

  it("stores settings that behave the same in one form, so duplicates are caught", () => {
    assert.deepEqual(csvRules.canonicalConfig?.({ filter1: "Status|eq|Paid", groupBy: "Region", measure: "Amount", calculation: "sum" }), csvRules.canonicalConfig?.({ filter1: "status|eq|PAID", groupBy: "region", measure: "AMOUNT", calculation: "sum" }));
  });

  it("parses filters", () => {
    assert.deepEqual(parseCondition("Status|eq|Paid"), { column: "Status", op: "eq", value: "Paid" });
    assert.deepEqual(parseCondition("Notes|empty|"), { column: "Notes", op: "empty", value: "" });
    assert.equal(parseCondition(""), null);
    assert.equal(typeof parseCondition("Status|like|x"), "string");
  });
});
