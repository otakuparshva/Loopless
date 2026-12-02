import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { getServerConfig } from "../env.server.ts";

const DEFAULT_TIMEOUT_MS = 5000;

/**
 * Privileged Supabase client using the service-role key.
 *
 * It bypasses row-level security, so it is for trusted server-side work and system checks
 * only, and only after the user's access has been checked with their own session.
 * Never import this from client code.
 */
export function createAdminClient(options: { timeoutMs?: number } = {}): SupabaseClient {
  const config = getServerConfig();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  return createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(timeoutMs) }),
    },
  });
}
