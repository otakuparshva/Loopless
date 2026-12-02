"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { logger } from "@/lib/logging.server";
import { createUserClient } from "@/lib/supabase/server";
import { getAuthContext } from "@/modules/identity/auth.server";

/**
 * Switch between the Living Halloween World (dark) and Ashes World (light).
 * Works for visitors too: the choice is kept in an essential, non-sensitive cookie,
 * and saved to the profile when the user is signed in.
 */
export async function toggleThemeAction(): Promise<void> {
  const store = await cookies();
  const next = store.get("theme")?.value === "ashes" ? "dark" : "ashes";
  store.set("theme", next, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });

  // Saving to the profile is a convenience: if the session cannot be checked right now,
  // the cookie alone keeps the choice.
  const context = await getAuthContext().catch(() => null);
  if (context !== null) {
    const supabase = await createUserClient();
    const { error } = await supabase.from("profiles").update({ theme: next, updated_at: new Date().toISOString() }).eq("user_id", context.userId);
    // The cookie already changed the look, so a failed save is logged rather than shown.
    if (error) logger.warn("theme save failed", { code: error.code });
  }
  revalidatePath("/", "layout");
}
