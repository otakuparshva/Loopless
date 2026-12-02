import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { ThemeSync } from "@/components/theme-sync";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Loopless", template: "%s · Loopless" },
  description: "Loopless coordinates specialised agents to complete business tasks.",
  applicationName: "Loopless",
  appleWebApp: { capable: true, title: "Loopless", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0d10" },
    { media: "(prefers-color-scheme: light)", color: "#ebe8e3" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The theme cookie is set from the user's saved preference. It is not sensitive.
  const theme = (await cookies()).get("theme")?.value === "ashes" ? "ashes" : "dark";
  return (
    <html lang="en" data-theme={theme}>
      <body>
        <ThemeSync theme={theme} />
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
