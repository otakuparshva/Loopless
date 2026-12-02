import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Loopless", template: "%s · Loopless" },
  description: "Loopless coordinates specialised agents to complete business tasks.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The theme cookie is set from the user's saved preference. It is not sensitive.
  const theme = (await cookies()).get("theme")?.value === "ashes" ? "ashes" : "dark";
  return (
    <html lang="en" data-theme={theme}>
      <body>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
