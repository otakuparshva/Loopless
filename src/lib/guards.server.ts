import "server-only";

import { AppError } from "./errors.ts";
import { logger } from "./logging.server.ts";
import { createAdminClient } from "./supabase/admin.server.ts";

/**
 * Server-side rate limit backed by Postgres (security.md section 7). Fails closed:
 * if the limit cannot be checked, the request is refused.
 */
export async function enforceRateLimit(key: string, windowSeconds: number, max: number): Promise<void> {
  const { data, error } = await createAdminClient().rpc("consume_rate_limit", {
    p_key: key,
    p_window_seconds: windowSeconds,
    p_max: max,
  });
  if (error) {
    logger.error("rate limit check failed", { code: error.code });
    throw new AppError("DATABASE_UNAVAILABLE", "Loopless is temporarily unavailable. Please try again shortly.");
  }
  if (data !== true) {
    throw new AppError("RATE_LIMITED", "Too many requests. Please wait a moment and try again.");
  }
}

/**
 * CSRF protection for cookie-authenticated route handlers: the Origin header must match
 * the host the request was sent to. Server actions have this check built in.
 */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin === null || host === null) {
    throw new AppError("FORBIDDEN", "This request was refused.");
  }
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new AppError("FORBIDDEN", "This request was refused.");
  }
  if (originHost !== host) throw new AppError("FORBIDDEN", "This request was refused.");
}

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertUuid(value: unknown, label = "item"): string {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
    throw new AppError("NOT_FOUND", `That ${label} was not found.`);
  }
  return value;
}

/** Read a trimmed text field from form data with a length limit. */
export function textField(form: FormData, name: string, options: { max: number; min?: number; label: string }): string {
  const raw = form.get(name);
  const value = typeof raw === "string" ? raw.trim() : "";
  if (value.length < (options.min ?? 0)) {
    throw new AppError("BAD_REQUEST", options.min === 1 ? `${options.label} is required.` : `${options.label} must be at least ${options.min} characters.`);
  }
  if (value.length > options.max) {
    throw new AppError("BAD_REQUEST", `${options.label} must be at most ${options.max} characters.`);
  }
  return value;
}
