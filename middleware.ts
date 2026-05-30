import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Use the lightweight edge-compatible config for middleware (no MongoDB)
export const { auth: middleware } = NextAuth(authConfig);

export default middleware;

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
