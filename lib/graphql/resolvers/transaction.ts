import {
  getTransactions,
  deleteTransaction,
  getSpendingByDate,
  getCategoryTotals,
} from "@/lib/db/models/transaction";
import { getDb } from "@/lib/db/mongodb";
import {
  validateDate,
  validateOptionalDate,
  validateSearch,
  validateTransactionId,
  validateLabel,
} from "@/lib/validation";
import type { GraphQLContext } from "@/lib/graphql/context";

function requireAuth(ctx: GraphQLContext): string {
  if (!ctx.userId) throw new Error("Unauthorized");
  return ctx.userId;
}

export const transactionResolvers = {
  Query: {
    async transactions(
      _: unknown,
      args: { startDate?: string; endDate?: string; label?: string; search?: string },
      ctx: GraphQLContext
    ) {
      const userId = requireAuth(ctx);
      const txs = await getTransactions(userId, {
        startDate: validateOptionalDate(args.startDate, "startDate"),
        endDate: validateOptionalDate(args.endDate, "endDate"),
        label: args.label ? validateLabel(args.label) : undefined,
        search: validateSearch(args.search),
      });
      return txs.map((t) => ({ ...t, id: t._id }));
    },

    async spendingOverTime(
      _: unknown,
      args: { startDate: string; endDate: string },
      ctx: GraphQLContext
    ) {
      const userId = requireAuth(ctx);
      return getSpendingByDate(
        userId,
        validateDate(args.startDate, "startDate"),
        validateDate(args.endDate, "endDate")
      );
    },

    async categoryTotals(
      _: unknown,
      args: { startDate: string; endDate: string },
      ctx: GraphQLContext
    ) {
      const userId = requireAuth(ctx);
      return getCategoryTotals(
        userId,
        validateDate(args.startDate, "startDate"),
        validateDate(args.endDate, "endDate")
      );
    },
  },

  Mutation: {
    async deleteTransaction(_: unknown, args: { id: string }, ctx: GraphQLContext) {
      const userId = requireAuth(ctx);
      return deleteTransaction(validateTransactionId(args.id), userId);
    },

    async addLabelToTransaction(
      _: unknown,
      args: { transactionId: string; label: string },
      ctx: GraphQLContext
    ) {
      const userId = requireAuth(ctx);
      const txId = validateTransactionId(args.transactionId);
      const label = validateLabel(args.label);
      const db = await getDb();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await db.collection("transactions").updateOne(
        { _id: txId, userId } as any,
        { $set: { labels: [label] } }
      );
      return result.matchedCount > 0;
    },

    async removeLabelFromTransaction(
      _: unknown,
      args: { transactionId: string; label: string },
      ctx: GraphQLContext
    ) {
      const userId = requireAuth(ctx);
      const txId = validateTransactionId(args.transactionId);
      const label = validateLabel(args.label);
      const db = await getDb();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await db.collection("transactions").updateOne(
        { _id: txId, userId } as any,
        { $pull: { labels: label } } as any
      );
      return result.matchedCount > 0;
    },
  },
};
