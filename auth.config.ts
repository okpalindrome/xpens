import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

const APP_ORIGIN = process.env.AUTH_URL ?? "http://localhost:3000";

// Lightweight config for Edge Runtime (middleware) — no MongoDB adapter.
// This runs on every request so it must stay dependency-free.
export const authConfig: NextAuthConfig = {
  providers: [
    // Providers listed here are only used by the Edge middleware to know which
    // providers are configured — the actual OAuth flow is handled by lib/auth.ts.
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/no-access",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const path = nextUrl.pathname;

      const isAuthPage = path.startsWith("/login") || path.startsWith("/no-access");

      // ── Auth pages ───────────────────────────────────────────────────────────
      if (isAuthPage) {
        // Already signed in — redirect away from login/error pages.
        // Always redirect to the fixed app root, never to a user-supplied URL,
        // preventing open-redirect exploitation of the post-login redirect.
        if (isLoggedIn) return Response.redirect(new URL("/", nextUrl));
        return true;
      }

      // ── NextAuth internal routes ─────────────────────────────────────────────
      // /api/auth/* must be reachable without a session (OAuth callbacks, CSRF
      // endpoint, session API). Only these routes are bypassed — NOT all /api/*.
      if (path.startsWith("/api/auth")) return true;

      // ── Other API routes ─────────────────────────────────────────────────────
      // Return a JSON 401 instead of redirecting to /login so that API clients
      // (Apollo, fetch) receive a parseable error rather than unexpected HTML.
      if (path.startsWith("/api/")) {
        if (!isLoggedIn) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }
        return true;
      }

      // ── All other pages ──────────────────────────────────────────────────────
      return isLoggedIn;
    },
  },
};

// Exported for use in server-side callbackUrl validation
export { APP_ORIGIN };
