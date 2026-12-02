// Which pages a signed-out visitor may open. Used by the proxy; kept free of framework
// imports so it can be unit tested.
//
// The installable-app files (manifest, service worker, icons, offline page) and the
// companion download contain no personal data and must load for signed-out visitors.
const PUBLIC_PREFIXES = [
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/auth/",
  "/api/health",
  "/privacy",
  "/offline",
  "/manifest.webmanifest",
  "/sw.js",
  "/icons/",
  "/companion/",
];

export function isPublic(pathname: string): boolean {
  return pathname === "/" || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}
