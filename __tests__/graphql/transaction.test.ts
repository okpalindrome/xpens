import { transactionResolvers } from "@/lib/graphql/resolvers/transaction";
import type { GraphQLContext } from "@/lib/graphql/context";

jest.mock("@/lib/db/models/transaction", () => ({
  getTransactions: jest.fn(),
  deleteTransaction: jest.fn(),
  getSpendingByDate: jest.fn(),
}));

jest.mock("@/lib/db/mongodb", () => ({
  getDb: jest.fn().mockResolvedValue({
    collection: jest.fn().mockReturnValue({
      updateOne: jest.fn().mockResolvedValue({ matchedCount: 1 }),
    }),
  }),
}));

import { getTransactions, deleteTransaction } from "@/lib/db/models/transaction";

const mockCtx: GraphQLContext = { userId: "user123" };
const noAuthCtx: GraphQLContext = { userId: null };

describe("transaction resolvers", () => {
  beforeEach(() => jest.clearAllMocks());

  it("transactions query passes userId and filters to getTransactions", async () => {
    (getTransactions as jest.Mock).mockResolvedValue([]);
    await transactionResolvers.Query.transactions(
      {},
      { startDate: "2025-01-01", endDate: "2025-01-31" },
      mockCtx
    );
    expect(getTransactions).toHaveBeenCalledWith("user123", {
      startDate: "2025-01-01",
      endDate: "2025-01-31",
      label: undefined,
      search: undefined,
    });
  });

  it("transactions maps _id to id on each result", async () => {
    (getTransactions as jest.Mock).mockResolvedValue([
      { _id: "gmailid1", amount: 100, date: "2025-01-01", source: "1234",
        receiver: "pay@upi", utr: "abc", labels: [] },
    ]);
    const result = await transactionResolvers.Query.transactions({}, {}, mockCtx);
    expect(result[0].id).toBe("gmailid1");
  });

  it("deleteTransaction passes id and userId", async () => {
    (deleteTransaction as jest.Mock).mockResolvedValue(true);
    const result = await transactionResolvers.Mutation.deleteTransaction(
      {},
      { id: "msgid1" },
      mockCtx
    );
    expect(deleteTransaction).toHaveBeenCalledWith("msgid1", "user123");
    expect(result).toBe(true);
  });

  it("throws Unauthorized when userId is null", async () => {
    await expect(
      transactionResolvers.Query.transactions({}, {}, noAuthCtx)
    ).rejects.toThrow("Unauthorized");
  });
});
