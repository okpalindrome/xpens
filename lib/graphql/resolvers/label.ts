import { getLabels, createLabel, renameLabel, deleteLabel } from "@/lib/db/models/label";
import { validateLabel } from "@/lib/validation";
import type { GraphQLContext } from "@/lib/graphql/context";

function requireAuth(ctx: GraphQLContext): string {
  if (!ctx.userId) throw new Error("Unauthorized");
  return ctx.userId;
}

export const labelResolvers = {
  Query: {
    async labels(_: unknown, __: unknown, ctx: GraphQLContext) {
      const userId = requireAuth(ctx);
      return getLabels(userId);
    },
  },

  Mutation: {
    async createLabel(_: unknown, args: { name: string }, ctx: GraphQLContext) {
      const userId = requireAuth(ctx);
      const name = validateLabel(args.name);
      return createLabel(userId, name);
    },

    async renameLabel(
      _: unknown,
      args: { oldName: string; newName: string },
      ctx: GraphQLContext
    ) {
      const userId = requireAuth(ctx);
      const oldName = validateLabel(args.oldName);
      const newName = validateLabel(args.newName);
      return renameLabel(userId, oldName, newName);
    },

    async deleteLabel(_: unknown, args: { name: string }, ctx: GraphQLContext) {
      const userId = requireAuth(ctx);
      const name = validateLabel(args.name);
      return deleteLabel(userId, name);
    },
  },
};
