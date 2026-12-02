import type { NextConfig } from "next";

// Baseline security headers (security.md section 13).
// Not set yet, on purpose:
//  - Content-Security-Policy: needs the real UI in place; planned with Phase 3.
//  - Strict-Transport-Security: set once HTTPS is verified on the deployed domain (Phase 12).
//  - Permissions-Policy denies camera, microphone and geolocation for now; revisit when
//    audio input is built.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
