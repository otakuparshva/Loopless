import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { escapeMarkdown, resultToMarkdown } from "./report-markdown.ts";

describe("resultToMarkdown", () => {
  it("escapes values from user files so they cannot change the document structure", () => {
    assert.equal(escapeMarkdown("a|b"), "a\\|b");
    assert.equal(escapeMarkdown("[x](javascript:alert(1))"), "\\[x\\]\\(javascript:alert\\(1\\)\\)");
    assert.equal(escapeMarkdown("<img src=x>"), "\\<img src=x\\>");
    assert.equal(escapeMarkdown("line\nbreak"), "line break");
  });

  it("includes the summary, tables, checks and warnings", () => {
    const markdown = resultToMarkdown("Report", {
      summary: "Done.",
      report: [{ type: "table", columns: ["Item", "Total"], rows: [["A|1", "5"]] }],
      checks: [{ name: "Totals", passed: false, detail: "Mismatch." }],
      warnings: ["Ragged rows."],
      data: {},
    });
    assert.match(markdown, /\| Item \| Total \|/);
    assert.match(markdown, /A\\\|1/);
    assert.match(markdown, /Did not pass: Totals/);
    assert.match(markdown, /## Warnings/);
  });
});
