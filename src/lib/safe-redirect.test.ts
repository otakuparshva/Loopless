import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { safeRelativePath } from "./safe-redirect.ts";

describe("safeRelativePath", () => {
  it("keeps same-site paths and their query", () => {
    assert.equal(safeRelativePath("/reset-password", "/x"), "/reset-password");
    assert.equal(safeRelativePath("/tasks/new?workflow=1", "/x"), "/tasks/new?workflow=1");
  });

  it("rejects every way of escaping to another site", () => {
    for (const attack of ["//evil.com", "/\\evil.com", "/\t/evil.com", "/\n/evil.com", "https://evil.com", "evil.com", "/%09/evil.com".replace("%09", "\t")]) {
      assert.equal(safeRelativePath(attack, "/fallback"), "/fallback", JSON.stringify(attack));
    }
  });

  it("uses the fallback when nothing is given", () => {
    assert.equal(safeRelativePath(null, "/fallback"), "/fallback");
    assert.equal(safeRelativePath("", "/fallback"), "/fallback");
  });
});
