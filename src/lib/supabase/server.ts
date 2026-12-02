import "server-only";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { getServerConfig } from "../env.server.ts";

/**
 * Supabase client acting as the signed-in user. Every query runs under row-level security
 * with the user's own session, read from HttpOnly cookies.
 */
export async function createUserClient(): Promise<SupabaseClient> {
  const config = getServerConfig();
  const cookieStore = await cookies();
  return createServerClient(config.supabaseUrl, config.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes the session on the next request instead.
        }
      },
    },
  });
}
