import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createLogger, redact } from "./logger.ts";

function capture() {
  const lines: string[] = [];
  return { lines, sink: (line: string) => void lines.push(line) };
}

describe("redact", () => {
  it("replaces sensitive keys at any depth without changing the input", () => {
    const input = { user: "a", nested: { apiKey: "k", list: [{ password: "p" }] }, token: "t" };
    const output = redact(input) as typeof input;
    assert.equal(output.token, "[REDACTED]");
    assert.equal(output.nested.apiKey, "[REDACTED]");
    assert.equal(output.nested.list[0]?.password, "[REDACTED]");
    assert.equal(output.user, "a");
    assert.equal(input.token, "t");
  });

  it("reduces errors to name and message", () => {
    const output = redact(new Error("boom")) as { name: string; message: string; stack?: string };
    assert.equal(output.message, "boom");
    assert.equal(output.stack, undefined);
  });
});

describe("createLogger", () => {
  it("writes one JSON object per line with level and message", () => {
    const { lines, sink } = capture();
    createLogger("info", sink).info("hello", { requestId: "r1" });
    assert.equal(lines.length, 1);
    const record = JSON.parse(lines[0] ?? "{}") as Record<string, unknown>;
    assert.equal(record.level, "info");
    assert.equal(record.message, "hello");
    assert.equal(record.requestId, "r1");
  });

  it("drops records below the minimum level", () => {
    const { lines, sink } = capture();
    const logger = createLogger("warn", sink);
    logger.debug("a");
    logger.info("b");
    logger.warn("c");
    assert.equal(lines.length, 1);
  });

  it("redacts secrets in fields and in child base fields", () => {
    const { lines, sink } = capture();
    createLogger("info", sink).child({ authorization: "Bearer abc" }).info("x", { password: "p" });
    assert.ok(!(lines[0] ?? "").includes("Bearer abc"));
    assert.ok(!(lines[0] ?? "").includes('"p"'));
  });
});
