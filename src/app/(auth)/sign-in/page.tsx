import type { Metadata } from "next";

import { safeRelativePath } from "@/lib/safe-redirect";
import { redirectIfSignedIn } from "@/modules/identity/auth.server";
import { SignInForm } from "../forms";

export const metadata: Metadata = { title: "Sign in" };

const NOTICES: Record<string, string> = {
  failed: "Google sign-in did not finish. Try again, or sign in with your email.",
  unavailable: "Google sign-in is not available right now. Sign in with your email instead.",
};

const LINK_NOTICES: Record<string, string> = {
  invalid: "That link has expired or was already used. Sign in, or request a new link.",
  "other-browser": "That link was opened in a different browser from the one you signed up in. If you just confirmed your email address, sign in here.",
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; oauth?: string; link?: string }> }) {
  const params = await searchParams;
  const next = safeRelativePath(params.next, "/tasks/new");
  await redirectIfSignedIn(next);
  const notice = (params.oauth ? NOTICES[params.oauth] : undefined) ?? (params.link ? LINK_NOTICES[params.link] : undefined) ?? null;
  return <SignInForm next={next} notice={notice} />;
}
