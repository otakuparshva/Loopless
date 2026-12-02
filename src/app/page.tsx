import { redirect } from "next/navigation";

import { getAuthContext } from "@/modules/identity/auth.server";

// The working application is the product: there is no marketing landing page (D-026).
export default async function HomePage() {
  const context = await getAuthContext();
  redirect(context === null ? "/sign-in" : "/tasks/new");
}
