import { syncEmails } from "@/lib/email/sync";
import { validateDate } from "@/lib/validation";
import type { GraphQLContext } from "@/lib/graphql/context";

function requireAuth(ctx: GraphQLContext): string {
  if (!ctx.userId) throw new Error("Unauthorized");
  return ctx.userId;
}

export const syncResolvers = {
  Mutation: {
    async syncEmails(
      _: unknown,
      args: { startDate: string; endDate: string },
      ctx: GraphQLContext
    ) {
      const userId = requireAuth(ctx);
      return syncEmails(
        userId,
        validateDate(args.startDate, "startDate"),
        validateDate(args.endDate, "endDate")
      );
    },
  },
};
