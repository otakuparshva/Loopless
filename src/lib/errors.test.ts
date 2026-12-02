import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AppError, toSafeError } from "./errors.ts";

describe("toSafeError", () => {
  it("returns the safe message and status of an AppError", () => {
    const { status, body } = toSafeError(new AppError("NOT_FOUND", "Not here."), "req-1");
    assert.equal(status, 404);
    assert.deepEqual(body, {
      error: { code: "NOT_FOUND", message: "Not here.", requestId: "req-1" },
    });
  });

  it("does not leak the cause of an AppError", () => {
    const error = new AppError("CONFIG_INVALID", "Not configured.", {
      cause: new Error("SUPABASE_SERVICE_ROLE_KEY is required"),
    });
    const { body } = toSafeError(error, "req-2");
    assert.ok(!JSON.stringify(body).includes("SUPABASE_SERVICE_ROLE_KEY"));
  });

  it("hides the details of unknown errors", () => {
    const { status, body } = toSafeError(new Error("password=hunter2 at db.internal"), "req-3");
    assert.equal(status, 500);
    assert.equal(body.error.code, "INTERNAL");
    assert.ok(!JSON.stringify(body).includes("hunter2"));
  });
});
