import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { describeIssues, parseLogLevel, parseServerEnv } from "./env-schema.ts";

const valid = {
  APP_ENV: "development",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "public-fixture",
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
        "NEXT_PUBLIC_SUPABASE_ANON_KEY",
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

  it("requires an https APP_URL in production and accepts it", () => {
    const missing = parseServerEnv({ ...valid, APP_ENV: "production" });
    assert.equal(missing.ok, false);
    const insecure = parseServerEnv({ ...valid, APP_ENV: "production", APP_URL: "http://example.com" });
    assert.equal(insecure.ok, false);
    const good = parseServerEnv({ ...valid, APP_ENV: "production", APP_URL: "https://app.example.com/path" });
    assert.equal(good.ok && good.config.appUrl, "https://app.example.com");
    const dev = parseServerEnv(valid);
    assert.equal(dev.ok && dev.config.appUrl, null);
  });

  it("works with the variables set by Vercel and its Supabase integration", () => {
    const result = parseServerEnv({
      VERCEL_ENV: "production",
      VERCEL_PROJECT_PRODUCTION_URL: "loopless.vercel.app",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public-fixture",
      SUPABASE_SECRET_KEY: "fixture-value",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.config.appEnv, "production");
      assert.equal(result.config.appUrl, "https://loopless.vercel.app");
      assert.equal(result.config.supabaseAnonKey, "public-fixture");
    }
    const preview = parseServerEnv({ ...valid, APP_ENV: undefined, VERCEL_ENV: "preview", VERCEL_URL: "loopless-abc.vercel.app" });
    assert.equal(preview.ok && preview.config.appEnv, "staging");
    assert.equal(preview.ok && preview.config.appUrl, "https://loopless-abc.vercel.app");
  });

  it("prefers explicit Loopless settings over platform defaults", () => {
    const result = parseServerEnv({ ...valid, APP_ENV: "staging", APP_URL: "https://app.example.com", VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "other.vercel.app" });
    assert.equal(result.ok && result.config.appEnv, "staging");
    assert.equal(result.ok && result.config.appUrl, "https://app.example.com");
  });

  it("rejects a service-role key that equals the public key", () => {
    const result = parseServerEnv({ ...valid, SUPABASE_SERVICE_ROLE_KEY: "public-fixture" });
    assert.equal(result.ok, false);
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
