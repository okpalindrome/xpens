import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import clientPromise from "@/lib/db/mongodb";
import { getDb } from "@/lib/db/mongodb";
import { isUserInvited, upsertUserTokens } from "@/lib/db/models/user";
import { APP_ORIGIN } from "@/auth.config";

const isProd = process.env.NODE_ENV === "production";

// ── Allowlisted image host for Google profile pictures ───────────────────────
const ALLOWED_IMAGE_HOSTS = ["lh3.googleusercontent.com"];

function sanitizeGoogleImageUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    if (!ALLOWED_IMAGE_HOSTS.includes(parsed.hostname)) return null;
    // Strip query params (tracking, resize params) — keep origin + path only
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return null;
  }
}

function sanitizeName(name: unknown): string | null {
  if (typeof name !== "string" || !name.trim()) return null;
  // Strip control characters; cap at a sensible display length
  return name.replace(/[\x00-\x1F\x7F]/g, "").trim().slice(0, 100) || null;
}

// ── callbackUrl guard ────────────────────────────────────────────────────────
// NextAuth v5 validates callbackUrl internally, but we add our own check as
// defence-in-depth against open-redirect if framework behaviour ever changes.
export function isSafeCallbackUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url, APP_ORIGIN);
    return parsed.origin === new URL(APP_ORIGIN).origin;
  } catch {
    return false;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: MongoDBAdapter(clientPromise),
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,

      // ── OAuth security checks ──────────────────────────────────────────────
      // pkce  — Proof Key for Code Exchange (RFC 7636). Prevents authorization
      //         code interception attacks: even if the code is stolen in transit,
      //         it cannot be exchanged without the code_verifier held server-side.
      // state — Binds the authorization request to the callback; prevents CSRF.
      //         An attacker cannot complete a flow they did not initiate.
      // nonce — Included in the ID token; prevents ID token replay attacks where
      //         a captured token is replayed against a different session.
      checks: ["pkce", "state", "nonce"],

      // allowDangerousEmailAccountLinking is required here because the MongoDB
      // adapter may have a users document (from a previous session) without a
      // corresponding Google accounts document, causing OAuthAccountNotLinked.
      // Risk is mitigated by: (1) invite-only access gate, (2) email_verified
      // assertion below, (3) Google's own email verification requirement.
      allowDangerousEmailAccountLinking: true,

      authorization: {
        params: {
          scope: [
            "openid",
            "email",
            "profile",
            "https://www.googleapis.com/auth/gmail.readonly",
          ].join(" "),
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      // ── 1. Require a verified email address ─────────────────────────────────
      // Rejects logins from Google accounts whose email has not been verified by
      // Google — mitigates "Unverified User Registration" attack (PortSwigger §7).
      const p = profile as Record<string, unknown> | undefined;
      if (!user.email || typeof user.email !== "string") return false;
      if (p?.email_verified === false) return "/no-access"; // explicit false only
      if (account?.provider === "google" && p && p.email_verified !== true) {
        return "/no-access";
      }

      // ── 2. Normalise email before invite check ───────────────────────────────
      // Prevents case-variation bypass (e.g. "Admin@Example.com" vs "admin@example.com")
      const email = user.email.toLowerCase().trim();

      // ── 3. Invite gate ───────────────────────────────────────────────────────
      const invited = await isUserInvited(email);
      if (!invited) return "/no-access";

      if (account?.provider === "google" && user.id) {
        const googleName = sanitizeName(p?.name);
        const googleImage = sanitizeGoogleImageUrl(
          typeof p?.picture === "string" ? p.picture : (p?.image as string | undefined)
        );

        // Sync verified name/photo into users collection — overwrites any stale
        // value the adapter may have seeded from a previous DB record.
        if (googleName || googleImage) {
          const db = await getDb();
          await db.collection("users").updateOne(
            { email },
            {
              $set: {
                ...(googleName && { name: googleName }),
                ...(googleImage && { image: googleImage }),
              },
            }
          );
        }

        if (account.access_token) {
          await upsertUserTokens(
            user.id,
            account.access_token,
            account.refresh_token ?? null
          );
        }
      }
      return true;
    },

    async jwt({ token, user, profile }) {
      const p = profile as Record<string, unknown> | undefined;

      // profile is only present on initial OAuth sign-in
      if (p) {
        const name = sanitizeName(p.name);
        if (name) token.name = name;
        const photo = sanitizeGoogleImageUrl(
          typeof p.picture === "string" ? p.picture : (p.image as string | undefined)
        );
        if (photo) token.picture = photo;
      }

      if (!token.name && user?.name) token.name = sanitizeName(user.name) ?? token.name;
      if (!token.picture && user?.image)
        token.picture = sanitizeGoogleImageUrl(user.image) ?? token.picture;

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        if (token.sub) session.user.id = token.sub;
        if (token.name) session.user.name = token.name as string;
        if (token.picture) session.user.image = token.picture as string;
      }
      return session;
    },
  },
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/no-access",
  },
  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        sameSite: "lax" as const,
        path: "/",
        secure: isProd,
      },
    },
  },
  // trustHost is required when running behind a reverse proxy.
  // Set AUTH_URL in .env.local/.env.production to the canonical HTTPS URL.
  trustHost: true,
});
