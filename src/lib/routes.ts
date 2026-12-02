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

/** A path matches a prefix exactly or as a parent folder, so "/sign-in" never matches "/sign-install". */
export function isPublic(pathname: string): boolean {
  if (pathname === "/") return true;
  return PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`));
}
