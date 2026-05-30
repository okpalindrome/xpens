import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Next.js 15 requires 'unsafe-inline' for its bootstrap scripts; Tailwind requires
// it for injected styles. 'unsafe-eval' is only needed for hot-reload in dev.
const CSP = [
  "default-src 'none'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://lh3.googleusercontent.com",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws://localhost:* http://localhost:*" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  // HSTS only over HTTPS — skip in dev to avoid locking localhost to HTTPS
  ...(!isDev
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  serverExternalPackages: ["mongodb"],
  // Keep AUTH_URL server-side only — do not expose via env key (client bundle)
  // Set AUTH_URL and NEXTAUTH_URL in .env.local for NextAuth v5 beta compatibility
  async headers() {
    return [
      // Global security headers for all routes
      { source: "/(.*)", headers: securityHeaders },
      // Auth pages and OAuth callback: use no-referrer so the authorization
      // code that briefly appears in the callback URL query string is never
      // sent in the Referer header to any sub-resource (PortSwigger §5 — code
      // leakage via Referer). Overrides the global strict-origin-when-cross-origin.
      {
        source: "/(login|no-access|api/auth/:path*)",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
    ];
  },
};

export default nextConfig;
