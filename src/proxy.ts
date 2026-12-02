import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { isPublic } from "./lib/routes";
import { sessionState } from "./lib/supabase/session";

/**
 * Refreshes the Supabase session cookie on every request and sends signed-out visitors
 * of protected pages to sign-in, remembering where they were going. This is a convenience
 * only: every page, action and API route checks authorisation again on the server.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Same fallback as the environment validation: the Vercel Supabase integration may use either name.
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anonKey) {
    // Not configured: let pages render their configuration message.
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, cacheHeaders) {
        // Refreshed tokens go to the page being rendered (request) and to the browser (response).
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        // Required by @supabase/ssr: a response that sets auth cookies must never be cached,
        // otherwise one user's session could be served to another.
        for (const [key, value] of Object.entries(cacheHeaders)) response.headers.set(key, value);
      },
    },
  });

  const state = sessionState(await supabase.auth.getUser());

  const { pathname, search } = request.nextUrl;
  // Only a definite "signed out" leads to sign-in. When Supabase cannot be reached the
  // request continues and the page reports a temporary problem instead of logging the
  // person out.
  if (state === "signed_out" && !isPublic(pathname) && !pathname.startsWith("/api/")) {
    const signIn = request.nextUrl.clone();
    signIn.pathname = "/sign-in";
    signIn.search = "";
    signIn.searchParams.set("next", `${pathname}${search}`);
    const redirect = NextResponse.redirect(signIn);
    // Carry over cookie changes, such as clearing an expired session.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    redirect.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate, max-age=0");
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
