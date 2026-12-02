import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { csvCompare } from "./csv-compare.ts";
import { csvSummary } from "./csv-summary.ts";
import { parseCsv, parseNumber } from "./csv.ts";
import { jsonInspect } from "./json-inspect.ts";
import { textStats } from "./text-stats.ts";
import { CapabilityInputError } from "./types.ts";

const csv = (name: string, text: string) => ({ name, kind: "csv" as const, text });

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, CRLF and a byte-order mark", () => {
    const table = parseCsv('\uFEFFname,note\r\n"Smith, J","said ""hi"""\r\nLee,\r\n');
    assert.deepEqual(table.header, ["name", "note"]);
    assert.deepEqual(table.rows, [["Smith, J", 'said "hi"'], ["Lee", ""]]);
  });

  it("rejects an unclosed quote and an empty file", () => {
    assert.throws(() => parseCsv('a,b\n"open,1\n'), CapabilityInputError);
    assert.throws(() => parseCsv(""), CapabilityInputError);
  });
});

describe("parseNumber", () => {
  it("reads business number formats", () => {
    assert.equal(parseNumber("1,234.50"), 1234.5);
    assert.equal(parseNumber("$1,000"), 1000);
    assert.equal(parseNumber("(120)"), -120);
    assert.equal(parseNumber("12%"), 12);
    assert.equal(parseNumber("abc"), null);
    assert.equal(parseNumber(""), null);
    assert.equal(parseNumber("1,23"), null);
  });
});

describe("csv.summary", () => {
  it("totals numeric columns and passes its checks", () => {
    const result = csvSummary.run([csv("sales.csv", "sku,qty,price\nA,2,1.10\nB,3,2.20\n")], {});
    assert.match(result.summary, /2 rows across 3 columns/);
    assert.ok(result.checks.every((check) => check.passed));
    const columns = result.data.columns as Array<{ name: string; total?: number }>;
    assert.equal(columns.find((col) => col.name === "qty")?.total, 5);
  });

  it("warns about rows that do not match the header", () => {
    const result = csvSummary.run([csv("bad.csv", "a,b\n1,2\n3\n")], {});
    assert.equal(result.warnings.length, 1);
    assert.ok(result.checks.some((check) => !check.passed));
  });
});

describe("csv.compare", () => {
  const before = csv("may.csv", "sku,revenue,units\nA,100,1\nB,200,2\nC,50,1\n");
  const after = csv("june.csv", "sku,revenue,units\nA,150,2\nB,180,2\nD,70,1\n");

  it("detects added, removed and changed rows and verifies totals", () => {
    const result = csvCompare.run([before, after], {});
    assert.equal(result.data.keyColumn, "sku");
    assert.deepEqual(result.data.added, ["D"]);
    assert.deepEqual(result.data.removed, ["C"]);
    const totals = result.data.totals as Array<{ name: string; totalBefore: number; totalAfter: number }>;
    assert.deepEqual(totals.find((total) => total.name === "revenue"), { name: "revenue", totalBefore: 350, totalAfter: 400 });
    assert.ok(result.checks.every((check) => check.passed));
    assert.match(result.summary, /350 to 400/);
  });

  it("uses a configured identifying column and rejects a missing one", () => {
    assert.equal(csvCompare.run([before, after], { keyColumn: "sku" }).data.keyColumn, "sku");
    assert.throws(() => csvCompare.run([before, after], { keyColumn: "nope" }), CapabilityInputError);
  });

  it("explains when no identifying column exists", () => {
    const x = csv("x.csv", "name,amount\nA,1\nA,2\n");
    assert.throws(() => csvCompare.run([x, x], {}), CapabilityInputError);
  });
});

describe("text.stats", () => {
  it("counts words and reads Markdown headings", () => {
    const result = textStats.run([{ name: "n.md", kind: "md", text: "# Plan\n\nRevenue grew. Revenue matters.\n\n## Next\nHire." }], {});
    assert.equal(result.data.headings, 2);
    // Plan, Revenue, grew, Revenue, matters, Next, Hire
    assert.equal(result.data.words, 7);
    assert.ok(result.checks.every((check) => check.passed));
  });

  it("rejects an empty document", () => {
    assert.throws(() => textStats.run([{ name: "e.txt", kind: "txt", text: "  \n" }], {}), CapabilityInputError);
  });
});

describe("json.inspect", () => {
  it("describes a list of records", () => {
    const result = jsonInspect.run([{ name: "d.json", kind: "json", text: '[{"id":1,"name":"a"},{"id":2}]' }], {});
    assert.match(result.summary, /list of 2 items/);
    assert.ok(result.checks.every((check) => check.passed));
  });

  it("rejects invalid JSON", () => {
    assert.throws(() => jsonInspect.run([{ name: "d.json", kind: "json", text: "{nope" }], {}), CapabilityInputError);
  });
});
