import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { loadServerConfig } from "@/lib/env.server";
import { getAuthContext, type AuthContext } from "@/modules/identity/auth.server";
import { GuestWorkspace } from "./guest-workspace";

// The working application is the product: visitors see the workspace first, not a
// marketing page (D-026). Signed-in users go straight to their own workspace.
export default async function HomePage() {
  let context: AuthContext | null = null;
  let checkFailed = false;
  try {
    context = await getAuthContext();
  } catch {
    // The public home page must always load, even if sign-in cannot be checked right now.
    checkFailed = true;
  }
  if (context !== null) redirect(context.mfaRequired ? "/sign-in/mfa" : "/tasks/new");
  const theme = (await cookies()).get("theme")?.value === "ashes" ? "ashes" : "dark";
  return <GuestWorkspace configured={loadServerConfig().ok} theme={theme} sessionCheckFailed={checkFailed} />;
}
