import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { describeIssues, parseLogLevel, parseServerEnv } from "./env-schema.ts";

const valid = {
  APP_ENV: "development",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "fixture-value",
};

describe("parseServerEnv", () => {
  it("accepts a complete configuration", () => {
    const result = parseServerEnv(valid);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.config.appEnv, "development");
      assert.equal(result.config.logLevel, "info");
      assert.equal(result.config.supabaseUrl, "https://example.supabase.co");
    }
  });

  it("reports every missing required variable by name", () => {
    const result = parseServerEnv({});
    assert.equal(result.ok, false);
    if (!result.ok) {
      const names = result.issues.map((issue) => issue.variable).sort();
      assert.deepEqual(names, [
        "APP_ENV",
        "NEXT_PUBLIC_SUPABASE_URL",
        "SUPABASE_SERVICE_ROLE_KEY",
      ]);
    }
  });

  it("treats blank values as missing", () => {
    const result = parseServerEnv({ ...valid, SUPABASE_SERVICE_ROLE_KEY: "   " });
    assert.equal(result.ok, false);
  });

  it("rejects an unknown APP_ENV and an unknown LOG_LEVEL", () => {
    const result = parseServerEnv({ ...valid, APP_ENV: "prod", LOG_LEVEL: "verbose" });
    assert.equal(result.ok, false);
    if (!result.ok) {
      const names = result.issues.map((issue) => issue.variable);
      assert.ok(names.includes("APP_ENV"));
      assert.ok(names.includes("LOG_LEVEL"));
    }
  });

  it("rejects http URLs outside local development", () => {
    const remote = parseServerEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: "http://example.com" });
    assert.equal(remote.ok, false);
    const production = parseServerEnv({
      ...valid,
      APP_ENV: "production",
      NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
    });
    assert.equal(production.ok, false);
    const local = parseServerEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321" });
    assert.equal(local.ok, true);
  });

  it("rejects a service-role value exposed through a NEXT_PUBLIC_ name", () => {
    const result = parseServerEnv({ ...valid, NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: "x" });
    assert.equal(result.ok, false);
  });

  it("never includes configured values in issue text", () => {
    const secret = "super-secret-value-123";
    const result = parseServerEnv({
      APP_ENV: secret,
      NEXT_PUBLIC_SUPABASE_URL: secret,
      SUPABASE_SERVICE_ROLE_KEY: secret,
      LOG_LEVEL: secret,
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(!describeIssues(result.issues).includes(secret));
    }
  });
});

describe("parseLogLevel", () => {
  it("falls back to info", () => {
    assert.equal(parseLogLevel(undefined), "info");
    assert.equal(parseLogLevel("nonsense"), "info");
    assert.equal(parseLogLevel("debug"), "debug");
  });
});
