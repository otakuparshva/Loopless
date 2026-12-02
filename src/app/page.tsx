import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { loadServerConfig } from "@/lib/env.server";
import { getAuthContext } from "@/modules/identity/auth.server";
import { GuestWorkspace } from "./guest-workspace";

// The working application is the product: visitors see the workspace first, not a
// marketing page (D-026). Signed-in users go straight to their own workspace.
export default async function HomePage() {
  const context = await getAuthContext();
  if (context !== null) redirect("/tasks/new");
  const theme = (await cookies()).get("theme")?.value === "ashes" ? "ashes" : "dark";
  return <GuestWorkspace configured={loadServerConfig().ok} theme={theme} />;
}
