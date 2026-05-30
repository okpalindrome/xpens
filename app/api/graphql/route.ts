import { ApolloServer } from "@apollo/server";
import { startServerAndCreateNextHandler } from "@as-integrations/next";
import { GraphQLError } from "graphql";
import { typeDefs } from "@/lib/graphql/schema";
import { transactionResolvers } from "@/lib/graphql/resolvers/transaction";
import { labelResolvers } from "@/lib/graphql/resolvers/label";
import { syncResolvers } from "@/lib/graphql/resolvers/sync";
import { createContext } from "@/lib/graphql/context";
import type { NextRequest } from "next/server";
import type { GraphQLContext } from "@/lib/graphql/context";

export const dynamic = "force-dynamic";

const isProd = process.env.NODE_ENV === "production";

// ── Rate limiter (per-IP, in-process) ────────────────────────────────────────
// Sufficient for a single-instance personal app. Replace with Redis for multi-node.
const rlMap = new Map<string, { count: number; resetAt: number }>();
const RL_MAX = 120;      // requests
const RL_WINDOW = 60_000; // per minute

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rlMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rlMap.set(ip, { count: 1, resetAt: now + RL_WINDOW });
    return true;
  }
  if (entry.count >= RL_MAX) return false;
  entry.count++;
  return true;
}

// Periodically prune expired entries to prevent unbounded memory growth
setInterval(() => {
  const now = Date.now();
  for (const [key, val] of rlMap) {
    if (now > val.resetAt) rlMap.delete(key);
  }
}, 5 * 60_000);

// ── Apollo Server ─────────────────────────────────────────────────────────────
const resolvers = {
  Query: {
    ...transactionResolvers.Query,
    ...labelResolvers.Query,
  },
  Mutation: {
    ...transactionResolvers.Mutation,
    ...labelResolvers.Mutation,
    ...syncResolvers.Mutation,
  },
};

const server = new ApolloServer<GraphQLContext>({
  typeDefs,
  resolvers,
  // Disable schema introspection in production to reduce attack surface
  introspection: !isProd,
  // Mask internal error details from clients in production
  formatError(formattedError, error) {
    if (isProd) {
      const code = (formattedError.extensions?.code as string) ?? "";
      // Pass through client-facing validation errors as-is
      if (code === "BAD_USER_INPUT" || code === "UNAUTHENTICATED") {
        return formattedError;
      }
      // Mask everything else — log server-side but return a generic message
      console.error("[GraphQL error]", error);
      return new GraphQLError("Internal server error", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }
    return formattedError;
  },
});

const handler = startServerAndCreateNextHandler<NextRequest, GraphQLContext>(server, {
  context: async () => createContext(),
});

function getClientIp(req: NextRequest): string {
  // X-Forwarded-For may be set by a trusted reverse proxy; take the first value only
  const xff = req.headers.get("x-forwarded-for");
  return (xff ? xff.split(",")[0] : null) ?? req.headers.get("x-real-ip") ?? "unknown";
}

const CORS_ORIGIN = process.env.AUTH_URL ?? "http://localhost:3000";

function corsHeaders(origin: string | null): HeadersInit {
  // Only allow requests from our own origin
  const allowed = origin && (origin === CORS_ORIGIN || !isProd) ? origin : CORS_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

// OPTIONS preflight
export async function OPTIONS(req: NextRequest) {
  return new Response(null, {
    status: 204,
    headers: corsHeaders(req.headers.get("origin")),
  });
}

// POST only — GET is intentionally not exposed to prevent CSRF via link/img tags
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return new Response(
      JSON.stringify({ errors: [{ message: "Too many requests" }] }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": "60",
          ...corsHeaders(req.headers.get("origin")),
        },
      }
    );
  }

  const res = await handler(req);
  // Attach CORS headers to every response
  const origin = req.headers.get("origin");
  const headers = corsHeaders(origin);
  Object.entries(headers).forEach(([k, v]) => res.headers.set(k, v));
  return res;
}
