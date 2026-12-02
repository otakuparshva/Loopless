import type { Metadata } from "next";

import { MfaForm } from "../../forms";

export const metadata: Metadata = { title: "Verify sign-in" };

export default function MfaPage() {
  return <MfaForm />;
}
