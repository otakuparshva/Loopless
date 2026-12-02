import type { Metadata } from "next";

import { safeRelativePath } from "@/lib/safe-redirect";
import { SignInForm } from "../forms";

export const metadata: Metadata = { title: "Sign in" };

const NOTICES: Record<string, string> = {
  failed: "Google sign-in did not finish. Try again, or sign in with your email.",
  unavailable: "Google sign-in is not available right now. Sign in with your email instead.",
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; oauth?: string; link?: string }> }) {
  const params = await searchParams;
  const notice =
    (params.oauth ? NOTICES[params.oauth] : undefined) ??
    (params.link === "invalid" ? "That link has expired or was already used. Sign in, or request a new link." : null);
  return <SignInForm next={safeRelativePath(params.next, "/tasks/new")} notice={notice} />;
}
