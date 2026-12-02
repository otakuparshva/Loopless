import { NextResponse, type NextRequest } from "next/server";

import { logger } from "@/lib/logging.server";
import { safeRelativePath } from "@/lib/safe-redirect";
import { createUserClient } from "@/lib/supabase/server";

function noStore(response: NextResponse): NextResponse {
  // Responses that set auth cookies must never be cached and served to another user.
  response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate, max-age=0");
  return response;
}

/** Return point after "Continue with Google": exchange the one-time code for a session. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeRelativePath(searchParams.get("next"), "/tasks/new");
  const failure = new URL("/sign-in?oauth=failed", origin);

  if (code === null) {
    if (searchParams.get("error")) logger.warn("google sign-in was cancelled or refused", { error: searchParams.get("error") });
    return noStore(NextResponse.redirect(failure));
  }
  try {
    const supabase = await createUserClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      logger.warn("google sign-in code exchange failed", { code: error.code });
      return noStore(NextResponse.redirect(failure));
    }
  } catch (error) {
    logger.error("google sign-in callback unavailable", { error });
    return noStore(NextResponse.redirect(failure));
  }
  // Accounts with two-step verification are sent to the code page by requireAuth().
  return noStore(NextResponse.redirect(new URL(next, origin)));
}
