import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isForbiddenEnvFile, scanText } from "./secret-patterns.mjs";

// Fake credentials are assembled at runtime so this file does not match its own patterns.
const fakeJwt = ["eyJ" + "a".repeat(12), "eyJ" + "b".repeat(12), "c".repeat(12)].join(".");
const fakePrivateKey = "-----BEGIN " + "PRIVATE KEY-----";

describe("scanText", () => {
  it("detects a JWT, a private key header and an assigned secret", () => {
    assert.equal(scanText(`token ${fakeJwt}`).length, 1);
    assert.equal(scanText(fakePrivateKey).length, 1);
    assert.equal(scanText(`SUPABASE_SERVICE_ROLE_KEY=${"x".repeat(30)}`).length, 1);
  });

  it("reports line numbers and never returns the matched value", () => {
    const findings = scanText(`ok\nSUPABASE_SERVICE_ROLE_KEY=${"y".repeat(30)}`);
    assert.deepEqual(findings, [{ line: 2, name: "assigned secret value" }]);
    assert.ok(!JSON.stringify(findings).includes("yyyy"));
  });

  it("ignores empty placeholders as used in .env.example", () => {
    assert.equal(scanText("SUPABASE_SERVICE_ROLE_KEY=").length, 0);
    assert.equal(scanText("SUPABASE_SERVICE_ROLE_KEY=your-service-role-key").length, 0);
  });
});

describe("isForbiddenEnvFile", () => {
  it("allows only .env.example", () => {
    assert.equal(isForbiddenEnvFile(".env"), true);
    assert.equal(isForbiddenEnvFile(".env.local"), true);
    assert.equal(isForbiddenEnvFile("apps/web/.env.production"), true);
    assert.equal(isForbiddenEnvFile(".env.example"), false);
    assert.equal(isForbiddenEnvFile("src/environment.ts"), false);
  });
});
