import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getAuthContext, type AuthContext } from "@/modules/identity/auth.server";
import { MfaForm } from "../../forms";

export const metadata: Metadata = { title: "Verify sign-in" };

/** Only reachable between password sign-in and the second step. */
export default async function MfaPage() {
  let context: AuthContext | null | undefined;
  try {
    context = await getAuthContext();
  } catch {
    // Cannot check right now: show the form; verifying will report the problem.
    context = undefined;
  }
  if (context === null) redirect("/sign-in");
  if (context !== undefined && !context.mfaRequired) redirect("/tasks/new");
  return <MfaForm />;
}
