import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { loadServerConfig } from "@/lib/env.server";
import { createUserClient } from "@/lib/supabase/server";

export type PlatformRole = "admin" | "developer";
export type Theme = "dark" | "ashes";

export type AuthContext = {
  userId: string;
  email: string;
  /** Derived from trusted server state (the user's membership), never from the client. */
  tenantId: string;
  roles: PlatformRole[];
  assurance: "aal1" | "aal2";
  mfaRequired: boolean;
  displayName: string | null;
  theme: Theme;
  memoryEnabled: boolean;
};

/**
 * Resolve the signed-in user. Uses getUser(), which validates the session with Supabase Auth
 * instead of trusting the cookie contents. Cached for the duration of one request.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  if (!loadServerConfig().ok) return null;
  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [profileResult, rolesResult, aalResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, default_tenant_id, theme, memory_enabled")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase.from("platform_roles").select("role").eq("user_id", user.id),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);

  const profile = profileResult.data as
    | { display_name: string | null; default_tenant_id: string; theme: Theme; memory_enabled: boolean }
    | null;
  if (profile === null) return null;

  // Confirm the membership exists rather than trusting the profile pointer alone.
  const { data: membership } = await supabase
    .from("memberships")
    .select("tenant_id")
    .eq("tenant_id", profile.default_tenant_id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (membership === null) return null;

  const roles = ((rolesResult.data ?? []) as Array<{ role: string }>)
    .map((row) => row.role)
    .filter((role): role is PlatformRole => role === "admin" || role === "developer");

  const current = aalResult.data?.currentLevel === "aal2" ? "aal2" : "aal1";
  const next = aalResult.data?.nextLevel === "aal2" ? "aal2" : "aal1";

  return {
    userId: user.id,
    email: user.email ?? "",
    tenantId: profile.default_tenant_id,
    roles,
    assurance: current,
    mfaRequired: next === "aal2" && current === "aal1",
    displayName: profile.display_name,
    theme: profile.theme === "ashes" ? "ashes" : "dark",
    memoryEnabled: profile.memory_enabled,
  };
});

/** For pages and actions that need a signed-in user. */
export async function requireAuth(): Promise<AuthContext> {
  const context = await getAuthContext();
  if (context === null) redirect("/sign-in");
  if (context.mfaRequired) redirect("/sign-in/mfa");
  return context;
}

export function hasRole(context: AuthContext, role: PlatformRole): boolean {
  return context.roles.includes(role);
}
