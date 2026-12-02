import type { Metadata } from "next";

import { redirectIfSignedIn } from "@/modules/identity/auth.server";
import { SignUpForm } from "../forms";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage() {
  await redirectIfSignedIn("/tasks/new");
  return <SignUpForm />;
}
