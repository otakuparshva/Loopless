import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ONLINE_WINDOW_MS,
  cleanDeviceName,
  connectionState,
  formatPairingCode,
  generateDeviceToken,
  generatePairingCode,
  hashSecret,
  isFinalJobStatus,
  normalizePairingCode,
  parseBearerToken,
  parseHeartbeat,
  parseJobReport,
  type DeviceSummary,
} from "./core.ts";

const NOW = Date.parse("2026-12-02T12:00:00Z");

function device(overrides: Partial<DeviceSummary> = {}): DeviceSummary {
  return {
    id: "d1",
    name: "Laptop",
    kiroStatus: "ready",
    kiroVersion: "3.6.2",
    companionVersion: "0.1.0",
    lastSeenAt: new Date(NOW - 5_000).toISOString(),
    createdAt: new Date(NOW - 86_400_000).toISOString(),
    ...overrides,
  };
}

describe("pairing codes", () => {
  it("generates 8 unambiguous characters", () => {
    for (let index = 0; index < 50; index += 1) {
      const code = generatePairingCode();
      assert.match(code, /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/);
    }
  });

  it("accepts the code as displayed and as typed casually", () => {
    const code = "ABCD2345";
    assert.equal(normalizePairingCode(formatPairingCode(code)), code);
    assert.equal(normalizePairingCode("abcd 2345"), code);
  });

  it("rejects codes with ambiguous or wrong characters or length", () => {
    assert.equal(normalizePairingCode("ABCD0345"), null);
    assert.equal(normalizePairingCode("ABCD234"), null);
    assert.equal(normalizePairingCode(12345678), null);
  });
});

describe("device tokens", () => {
  it("generates tokens the bearer parser accepts", () => {
    const token = generateDeviceToken();
    assert.equal(parseBearerToken(`Bearer ${token}`), token);
  });

  it("rejects missing, malformed and differently prefixed tokens", () => {
    assert.equal(parseBearerToken(null), null);
    assert.equal(parseBearerToken("Bearer abc"), null);
    assert.equal(parseBearerToken(`Basic ${generateDeviceToken()}`), null);
    assert.equal(parseBearerToken(`Bearer sb_${"a".repeat(43)}`), null);
  });

  it("hashes to 64 hex characters and never returns the input", () => {
    const token = generateDeviceToken();
    const hash = hashSecret(token);
    assert.match(hash, /^[0-9a-f]{64}$/);
    assert.notEqual(hash, token);
  });
});

describe("connection state", () => {
  it("is not connected without devices, and cannot queue", () => {
    const state = connectionState([], NOW);
    assert.equal(state.state, "not_connected");
    assert.equal(state.canQueue, false);
  });

  it("is ready when an online device reports Kiro ready", () => {
    assert.equal(connectionState([device()], NOW).state, "ready");
  });

  it("is offline when the last heartbeat is older than the window", () => {
    const state = connectionState([device({ lastSeenAt: new Date(NOW - ONLINE_WINDOW_MS - 1).toISOString() })], NOW);
    assert.equal(state.state, "offline");
    assert.equal(state.canQueue, true);
  });

  it("reports a missing or signed-out Kiro on an online device", () => {
    assert.equal(connectionState([device({ kiroStatus: "not_installed" })], NOW).state, "kiro_missing");
    assert.equal(connectionState([device({ kiroStatus: "signed_out" })], NOW).state, "kiro_signed_out");
    assert.equal(connectionState([device({ kiroStatus: "unknown" })], NOW).state, "kiro_problem");
  });

  it("prefers any ready device over others", () => {
    const state = connectionState([device({ id: "a", kiroStatus: "signed_out" }), device({ id: "b", name: "Desktop" })], NOW);
    assert.equal(state.state, "ready");
    assert.equal(state.device?.id, "b");
  });
});

describe("companion reports", () => {
  it("accepts a valid progress report", () => {
    const report = parseJobReport({ status: "running", output: "Hello", activity: [{ kind: "tool", text: "Reading notes.md" }] });
    assert.deepEqual(report, { status: "running", output: "Hello", activity: [{ kind: "tool", text: "Reading notes.md" }], error: null });
  });

  it("rejects statuses a companion may not set", () => {
    assert.equal(parseJobReport({ status: "queued" }), null);
    assert.equal(parseJobReport({ status: "claimed" }), null);
    assert.equal(parseJobReport({ status: "hacked" }), null);
  });

  it("rejects oversized and malformed content", () => {
    assert.equal(parseJobReport({ output: "x".repeat(20_001) }), null);
    assert.equal(parseJobReport({ activity: [{ kind: "shell", text: "rm" }] }), null);
    assert.equal(parseJobReport({ activity: new Array(21).fill({ kind: "info", text: "x" }) }), null);
    assert.equal(parseJobReport([]), null);
    assert.equal(parseJobReport(null), null);
  });

  it("validates heartbeats", () => {
    assert.deepEqual(parseHeartbeat({ kiroStatus: "ready", kiroVersion: " 3.6 ", companionVersion: "0.1.0" }), { kiroStatus: "ready", kiroVersion: "3.6", companionVersion: "0.1.0" });
    assert.equal(parseHeartbeat({ kiroStatus: "root" }), null);
  });

  it("knows which job states are final", () => {
    assert.equal(isFinalJobStatus("succeeded"), true);
    assert.equal(isFinalJobStatus("declined"), true);
    assert.equal(isFinalJobStatus("running"), false);
  });

  it("cleans computer names", () => {
    assert.equal(cleanDeviceName("<script>Laptop</script>"), "scriptLaptopscript");
    assert.equal(cleanDeviceName(""), "My computer");
    assert.equal(cleanDeviceName("x".repeat(100)).length, 60);
  });
});
