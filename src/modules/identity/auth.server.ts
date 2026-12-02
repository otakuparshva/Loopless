import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { loadServerConfig } from "@/lib/env.server";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logging.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { createUserClient } from "@/lib/supabase/server";
import { sessionState } from "@/lib/supabase/session";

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

type ProfileRow = { display_name: string | null; default_tenant_id: string; theme: Theme; memory_enabled: boolean };

const UNAVAILABLE = "Loopless could not check your sign-in just now. You are still signed in. Try again in a moment.";

/**
 * Accounts normally get their personal workspace from a database trigger at sign-up.
 * Accounts created before the database was set up have none. Without this repair they
 * would be signed in but sent back to sign-in on every page, which looks like a login loop.
 */
async function ensurePersonalWorkspace(userId: string): Promise<void> {
  const admin = createAdminClient();
  const { data: membership, error: membershipError } = await admin.from("memberships").select("tenant_id").eq("user_id", userId).limit(1).maybeSingle();
  if (membershipError) throw new AppError("DATABASE_UNAVAILABLE", UNAVAILABLE);

  let tenantId = (membership?.tenant_id as string | undefined) ?? null;
  let createdTenant = false;
  if (tenantId === null) {
    const { data: tenant, error } = await admin.from("tenants").insert({ name: "Personal workspace", kind: "personal" }).select("id").single();
    if (error || tenant === null) throw new AppError("DATABASE_UNAVAILABLE", UNAVAILABLE);
    tenantId = tenant.id as string;
    createdTenant = true;
    const { error: memberError } = await admin.from("memberships").insert({ tenant_id: tenantId, user_id: userId, role: "owner" });
    if (memberError) {
      await admin.from("tenants").delete().eq("id", tenantId);
      throw new AppError("DATABASE_UNAVAILABLE", UNAVAILABLE);
    }
  }

  const { error: profileError } = await admin.from("profiles").insert({ user_id: userId, default_tenant_id: tenantId });
  if (profileError) {
    // 23505: another request finished the repair first; remove the spare workspace.
    if (createdTenant) await admin.from("tenants").delete().eq("id", tenantId);
    if (profileError.code !== "23505") throw new AppError("DATABASE_UNAVAILABLE", UNAVAILABLE);
  }
  logger.info("personal workspace repaired", { createdTenant });
}

async function loadProfile(userId: string): Promise<ProfileRow | null> {
  const supabase = await createUserClient();
  const { data, error } = await supabase.from("profiles").select("display_name, default_tenant_id, theme, memory_enabled").eq("user_id", userId).maybeSingle();
  if (error) throw new AppError("DATABASE_UNAVAILABLE", UNAVAILABLE);
  return data as ProfileRow | null;
}

/**
 * Resolve the signed-in user. Uses getUser(), which validates the session with Supabase
 * Auth instead of trusting the cookie contents. Cached for the duration of one request.
 *
 * Returns null only when the visitor is definitely signed out. Throws a temporary error
 * when Supabase cannot be reached, so a network problem never logs anyone out.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  if (!loadServerConfig().ok) return null;
  const supabase = await createUserClient();
  const result = await supabase.auth.getUser();
  const state = sessionState(result);
  if (state === "signed_out") return null;
  const user = result.data.user;
  if (state === "unknown" || user === null) throw new AppError("DATABASE_UNAVAILABLE", UNAVAILABLE);

  let profile = await loadProfile(user.id);
  if (profile === null) {
    await ensurePersonalWorkspace(user.id);
    profile = await loadProfile(user.id);
    if (profile === null) throw new AppError("DATABASE_UNAVAILABLE", UNAVAILABLE);
  }

  const [membershipResult, rolesResult, aalResult] = await Promise.all([
    // Confirm the membership exists rather than trusting the profile pointer alone.
    supabase.from("memberships").select("tenant_id").eq("tenant_id", profile.default_tenant_id).eq("user_id", user.id).maybeSingle(),
    supabase.from("platform_roles").select("role").eq("user_id", user.id),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);
  // A failed two-step check must not be read as "no second step needed" (fail closed).
  if (membershipResult.error || rolesResult.error || aalResult.error) throw new AppError("DATABASE_UNAVAILABLE", UNAVAILABLE);
  if (membershipResult.data === null) {
    // Inconsistent data, not a sign-in problem: report it instead of looping through sign-in.
    logger.error("profile points to a workspace without membership");
    throw new AppError("FORBIDDEN", "Your workspace could not be opened. Contact support.");
  }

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

/**
 * For the sign-in and sign-up pages: someone who is already signed in goes straight to
 * the app instead of being asked to sign in again. If the session cannot be checked the
 * page is shown as normal.
 */
export async function redirectIfSignedIn(next: string): Promise<void> {
  let context: AuthContext | null = null;
  try {
    context = await getAuthContext();
  } catch {
    return;
  }
  if (context !== null) redirect(context.mfaRequired ? "/sign-in/mfa" : next);
}

export function hasRole(context: AuthContext, role: PlatformRole): boolean {
  return context.roles.includes(role);
}
