"use server";

import { createHash } from "node:crypto";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getServerConfig } from "@/lib/env.server";
import { AppError } from "@/lib/errors";
import { safeRelativePath } from "@/lib/safe-redirect";
import { enforceRateLimit } from "@/lib/guards.server";
import { logger } from "@/lib/logging.server";
import { createUserClient } from "@/lib/supabase/server";
import { recordAudit } from "@/modules/audit/audit.server";

export type FormState = { ok: boolean; message?: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// bcrypt, used by Supabase Auth, only reads the first 72 bytes of a password.
const PASSWORD_MIN = 12;
const PASSWORD_MAX = 72;

/** Client IP as reported by the hosting platform, or null when it is not available. */
async function clientIp(): Promise<string | null> {
  const list = await headers();
  const value = (list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0] ?? "").trim();
  return value === "" ? null : value;
}

/**
 * Rate limit by IP when known and always by a hash of the email, so neither rotating
 * headers nor a missing IP header can bypass the limit or lock out every user at once.
 */
async function limitAttempts(action: string, email: string | null, windowSeconds: number, perIp: number, perEmail: number): Promise<void> {
  const ip = await clientIp();
  if (ip !== null) await enforceRateLimit(`${action}-ip:${ip}`, windowSeconds, perIp);
  if (email !== null) {
    await enforceRateLimit(`${action}-email:${createHash("sha256").update(email).digest("hex")}`, windowSeconds, perEmail);
  }
}

/** Origin for links in emails. Configured in staging and production (APP_URL). */
async function siteOrigin(): Promise<string> {
  const config = getServerConfig();
  if (config.appUrl !== null) return config.appUrl;
  // Development only: environment validation requires APP_URL elsewhere.
  const list = await headers();
  const host = list.get("host") ?? "localhost:3000";
  return `${host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https"}://${host}`;
}

function readEmail(form: FormData): string {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) throw new AppError("BAD_REQUEST", "Enter a valid email address.");
  return email;
}

function readNewPassword(form: FormData): string {
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirmPassword") ?? "");
  if (password.length < PASSWORD_MIN) throw new AppError("BAD_REQUEST", `Use a password of at least ${PASSWORD_MIN} characters.`);
  if (new TextEncoder().encode(password).length > PASSWORD_MAX) throw new AppError("BAD_REQUEST", "That password is too long.");
  if (password !== confirm) throw new AppError("BAD_REQUEST", "The two passwords do not match.");
  return password;
}

function failure(error: unknown): FormState {
  if (error instanceof AppError) return { ok: false, message: error.safeMessage };
  logger.error("auth action failed", { error });
  return { ok: false, message: "Something went wrong. Please try again." };
}

/**
 * Start "Continue with Google". Supabase handles the Google exchange and sends the user
 * back to /auth/callback. The Google provider must be switched on in Supabase Auth.
 */
export async function signInWithGoogle(form: FormData): Promise<void> {
  const next = safeRelativePath(String(form.get("next") ?? ""), "/tasks/new");
  let url: string | null = null;
  try {
    await limitAttempts("oauth", null, 900, 30, 0);
    const supabase = await createUserClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) logger.warn("google sign-in could not start", { code: error.code });
    else url = data.url;
  } catch (error) {
    logger.error("google sign-in unavailable", { error });
  }
  redirect(url ?? "/sign-in?oauth=unavailable");
}

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  let destination = safeRelativePath(String(form.get("next") ?? ""), "/tasks/new");
  try {
    const email = readEmail(form);
    await limitAttempts("sign-in", email, 900, 30, 10);
    const password = String(form.get("password") ?? "");
    const supabase = await createUserClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      // One generic message: do not reveal whether the account exists.
      return { ok: false, message: "The email or password is incorrect, or the email address has not been confirmed yet." };
    }
    await recordAudit({ action: "auth.signed_in", actorUserId: data.user.id, tenantId: null });
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") destination = "/sign-in/mfa";
  } catch (error) {
    return failure(error);
  }
  redirect(destination);
}

export async function signUp(_prev: FormState, form: FormData): Promise<FormState> {
  let signedIn = false;
  try {
    const email = readEmail(form);
    await limitAttempts("sign-up", email, 3600, 10, 3);
    const password = readNewPassword(form);
    const supabase = await createUserClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${await siteOrigin()}/auth/confirm?next=/tasks/new` },
    });
    if (error) {
      if (error.code === "weak_password") return { ok: false, message: "Choose a stronger password." };
      return { ok: false, message: "Loopless could not create the account. Check the details and try again." };
    }
    signedIn = data.session !== null;
  } catch (error) {
    return failure(error);
  }
  // Email confirmation is off in this project: the user is signed in straight away.
  if (signedIn) redirect("/tasks/new");
  return { ok: true, message: "Check your email and open the confirmation link to finish creating your account." };
}

export async function requestPasswordReset(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    const email = readEmail(form);
    await limitAttempts("reset", email, 3600, 10, 3);
    const supabase = await createUserClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${await siteOrigin()}/auth/confirm?next=/reset-password`,
    });
    if (error) logger.warn("password reset request failed", { code: error.code });
  } catch (error) {
    return failure(error);
  }
  // Same answer whether or not the account exists.
  return { ok: true, message: "If an account exists for that email, a reset link is on its way." };
}

export async function updatePassword(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    const password = readNewPassword(form);
    const supabase = await createUserClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return { ok: false, message: "This reset link has expired. Request a new one." };
    await limitAttempts("password-change", userData.user.id, 3600, 20, 5);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { ok: false, message: "Loopless could not change the password. Try a different one." };
    // Sign out every other session after a password change (security.md section 3).
    await supabase.auth.signOut({ scope: "others" });
    await recordAudit({ action: "auth.password_changed", actorUserId: userData.user.id, tenantId: null });
  } catch (error) {
    return failure(error);
  }
  redirect("/tasks/new");
}

export async function verifyMfa(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    const code = String(form.get("code") ?? "").replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) return { ok: false, message: "Enter the 6-digit code from your authenticator app." };
    const supabase = await createUserClient();
    const { data: current } = await supabase.auth.getUser();
    await limitAttempts("mfa", current.user?.id ?? null, 900, 30, 10);
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const factor = factors?.totp.find((candidate) => candidate.status === "verified");
    if (!factor) return { ok: false, message: "No authenticator app is set up for this account." };
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    if (error) return { ok: false, message: "That code is not correct. Codes change every 30 seconds." };
  } catch (error) {
    return failure(error);
  }
  redirect("/tasks/new");
}

/**
 * Ends this browser's session: Supabase revokes its refresh token and the auth cookies are
 * cleared. Other devices stay signed in ("local" scope). Then back to the public home page.
 */
export async function signOut(): Promise<void> {
  try {
    const supabase = await createUserClient();
    const { data } = await supabase.auth.getUser();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) logger.warn("sign-out reported an error", { code: error.code });
    if (data.user) await recordAudit({ action: "auth.signed_out", actorUserId: data.user.id, tenantId: null });
  } catch (error) {
    // signOut() clears the cookies even when Supabase cannot be reached.
    logger.error("sign-out failed", { error });
  }
  redirect("/");
}
