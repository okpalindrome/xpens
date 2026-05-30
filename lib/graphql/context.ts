import { auth } from "@/lib/auth";

export interface GraphQLContext {
  userId: string | null;
}

export async function createContext(): Promise<GraphQLContext> {
  const session = await auth();
  return { userId: session?.user?.id ?? null };
}
