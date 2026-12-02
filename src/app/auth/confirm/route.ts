import { isAuthPKCECodeVerifierMissingError, type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { safeRelativePath } from "@/lib/safe-redirect";
import { logger } from "@/lib/logging.server";
import { createUserClient } from "@/lib/supabase/server";

const OTP_TYPES: readonly EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

function noStore(response: NextResponse): NextResponse {
  // Responses that set auth cookies must never be cached and served to another user.
  response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate, max-age=0");
  return response;
}

/**
 * Landing point for links in Loopless emails (confirm email, reset password).
 *
 * Supabase sends one of two link formats:
 * - `?code=…` (the default with @supabase/ssr, which uses the PKCE flow): exchanged for a
 *   session. It only works in the browser that started the sign-up or reset, because that
 *   browser holds the matching code-verifier cookie.
 * - `?token_hash=…&type=…` (a customised email template): verified directly.
 * On success the session cookies are set on this response and the user goes to `next`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = safeRelativePath(searchParams.get("next"), "/tasks/new");
  const failure = (reason: "invalid" | "other-browser") => noStore(NextResponse.redirect(new URL(`/sign-in?link=${reason}`, origin)));

  // Supabase reports an expired or already-used link in the query string.
  if (searchParams.get("error")) {
    logger.warn("email link refused by Supabase", { code: searchParams.get("error_code") });
    return failure("invalid");
  }

  try {
    const supabase = await createUserClient();
    if (code !== null) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        logger.warn("email link code exchange failed", { code: error.code });
        return failure(isAuthPKCECodeVerifierMissingError(error) ? "other-browser" : "invalid");
      }
    } else if (tokenHash !== null && type !== null && OTP_TYPES.includes(type as EmailOtpType)) {
      const { error } = await supabase.auth.verifyOtp({ type: type as EmailOtpType, token_hash: tokenHash });
      if (error) {
        logger.warn("email link verification failed", { code: error.code });
        return failure("invalid");
      }
    } else {
      return failure("invalid");
    }
  } catch (error) {
    // Configuration or network problems: never show an error page for an email link.
    logger.error("email link verification unavailable", { error });
    return failure("invalid");
  }
  return noStore(NextResponse.redirect(new URL(next, origin)));
}
