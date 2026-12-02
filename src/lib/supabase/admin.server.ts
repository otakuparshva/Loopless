import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { getServerConfig } from "../env.server.ts";

const REQUEST_TIMEOUT_MS = 5000;

/**
 * Privileged Supabase client using the service-role key.
 *
 * It bypasses row-level security, so it is for trusted server-side jobs and
 * system checks only. Request handlers acting for a user must use a client that
 * carries that user's session (added in Phase 2). Never import this from client code.
 */
export function createAdminClient(): SupabaseClient {
  const config = getServerConfig();
  return createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }),
    },
  });
}
