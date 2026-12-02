// How Loopless reads the result of supabase.auth.getUser().
//
// getUser() answers "no user" both when the visitor is genuinely signed out and when
// Supabase Auth could not be reached (timeout, network error, rate limit, server error,
// or a refresh discarded because another request refreshed at the same moment). Treating
// the second case as "signed out" sends signed-in people back to the sign-in page at
// random, so the two are kept apart here. Used by the proxy and by getAuthContext() so the
// server always reaches the same answer.

import { isAuthApiError, isAuthRefreshDiscardedError, isAuthRetryableFetchError, isAuthSessionMissingError } from "@supabase/supabase-js";

export type SessionState = "signed_in" | "signed_out" | "unknown";

/** Auth API answers that mean the session is not valid (expired, revoked, malformed). */
const SIGNED_OUT_STATUSES = new Set([400, 401, 403, 404, 422]);

export function classifyAuthError(error: unknown): Exclude<SessionState, "signed_in"> {
  if (error === null || error === undefined) return "signed_out";
  if (isAuthSessionMissingError(error)) return "signed_out";
  if (isAuthRetryableFetchError(error) || isAuthRefreshDiscardedError(error)) return "unknown";
  if (isAuthApiError(error)) return SIGNED_OUT_STATUSES.has(error.status) ? "signed_out" : "unknown";
  return "unknown";
}

export function sessionState(result: { data: { user: unknown }; error: unknown }): SessionState {
  if (result.data.user) return "signed_in";
  return classifyAuthError(result.error);
}
