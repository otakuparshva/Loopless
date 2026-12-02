import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Content-Security-Policy (security.md section 13).
// The browser only talks to this application: Supabase is called from the server, so
// connect-src is 'self'. Known trade-off: Next.js inline bootstrap scripts need
// 'unsafe-inline' for script-src unless nonce-based CSP is added. Development also needs
// 'unsafe-eval' for React's debugging tools.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // data: is needed for the authenticator QR code returned by Supabase Auth.
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  // Installable app: the service worker and manifest come from this site only.
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  // Supabase and Google: "Continue with Google" leaves the site to sign in, then returns.
  "form-action 'self' https://*.supabase.co https://accounts.google.com",
  "frame-ancestors 'none'",
].join("; ");

// Strict-Transport-Security is added once HTTPS is verified on the deployed domain (Phase 12).
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // Uploads go through server actions. Matches MAX_FILE_BYTES with room for form overhead.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The browser must always check for a new service worker, or updates would be missed.
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/companion/:file*",
        headers: [
          { key: "Cache-Control", value: "no-cache" },
          { key: "Content-Disposition", value: "attachment; filename=loopless-companion.mjs" },
          { key: "Content-Type", value: "text/javascript; charset=utf-8" },
        ],
      },
    ];
  },
};

export default nextConfig;
