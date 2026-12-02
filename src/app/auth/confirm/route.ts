import type { EmailOtpType } from "@supabase/supabase-js";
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

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = safeRelativePath(searchParams.get("next"), "/tasks/new");
  const failure = new URL("/sign-in?link=invalid", request.nextUrl.origin);

  if (tokenHash === null || type === null || !OTP_TYPES.includes(type as EmailOtpType)) {
    return noStore(NextResponse.redirect(failure));
  }
  try {
    const supabase = await createUserClient();
    const { error } = await supabase.auth.verifyOtp({ type: type as EmailOtpType, token_hash: tokenHash });
    if (error) {
      logger.warn("email link verification failed", { code: error.code });
      return noStore(NextResponse.redirect(failure));
    }
  } catch (error) {
    // Configuration or network problems: never show an error page for an email link.
    logger.error("email link verification unavailable", { error });
    return noStore(NextResponse.redirect(failure));
  }
  return noStore(NextResponse.redirect(new URL(next, request.nextUrl.origin)));
}
