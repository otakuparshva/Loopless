import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AuthApiError, AuthRetryableFetchError, AuthSessionMissingError } from "@supabase/supabase-js";

import { isPublic } from "../routes.ts";
import { classifyAuthError, sessionState } from "./session.ts";

describe("sessionState", () => {
  it("is signed in when Supabase returns a user", () => {
    assert.equal(sessionState({ data: { user: { id: "u1" } }, error: null }), "signed_in");
  });

  it("is signed out when there is no session cookie", () => {
    assert.equal(sessionState({ data: { user: null }, error: new AuthSessionMissingError() }), "signed_out");
  });

  it("is signed out when Supabase rejects an expired or revoked session", () => {
    for (const status of [400, 401, 403]) {
      assert.equal(classifyAuthError(new AuthApiError("Invalid Refresh Token", status, "refresh_token_not_found")), "signed_out");
    }
  });

  it("is unknown, never signed out, when Supabase cannot be reached", () => {
    assert.equal(classifyAuthError(new AuthRetryableFetchError("fetch failed", 0)), "unknown");
    assert.equal(classifyAuthError(new AuthApiError("Too many requests", 429, "over_request_rate_limit")), "unknown");
    assert.equal(classifyAuthError(new AuthApiError("Internal error", 500, "unexpected_failure")), "unknown");
    assert.equal(classifyAuthError(new Error("socket hang up")), "unknown");
  });
});

describe("public routes", () => {
  it("lets visitors open the home page and the sign-in pages", () => {
    for (const path of ["/", "/sign-in", "/sign-in/mfa", "/sign-up", "/forgot-password", "/auth/confirm", "/auth/callback", "/privacy", "/offline", "/manifest.webmanifest", "/sw.js"]) {
      assert.equal(isPublic(path), true, path);
    }
  });

  it("protects the workspace", () => {
    for (const path of ["/tasks", "/tasks/new", "/kiro", "/settings", "/agents", "/files", "/workflows", "/admin", "/reset-password", "/sign-install", "/privacy-export", "/sw.jsx"]) {
      assert.equal(isPublic(path), false, path);
    }
  });
});
