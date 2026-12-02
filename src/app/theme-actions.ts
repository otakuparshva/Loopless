"use server";

import { cookies } from "next/headers";

import { logger } from "@/lib/logging.server";
import { createUserClient } from "@/lib/supabase/server";
import { getAuthContext } from "@/modules/identity/auth.server";

/**
 * Save the chosen world: Living Halloween World (dark) or Ashes World (light).
 * Works for visitors too: the choice is kept in an essential, non-sensitive cookie,
 * and saved to the profile when the user is signed in.
 */
export async function setThemeAction(theme: unknown): Promise<void> {
  const next = theme === "ashes" ? "ashes" : "dark";
  (await cookies()).set("theme", next, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });

  // Saving to the profile is a convenience: if the session cannot be checked right now,
  // the cookie alone keeps the choice.
  const context = await getAuthContext().catch(() => null);
  if (context !== null) {
    const supabase = await createUserClient();
    const { error } = await supabase.from("profiles").update({ theme: next, updated_at: new Date().toISOString() }).eq("user_id", context.userId);
    if (error) logger.warn("theme save failed", { code: error.code });
  }
}
