import { labelResolvers } from "@/lib/graphql/resolvers/label";
import type { GraphQLContext } from "@/lib/graphql/context";

jest.mock("@/lib/db/models/label", () => ({
  getLabels: jest.fn(),
  createLabel: jest.fn(),
  renameLabel: jest.fn(),
  deleteLabel: jest.fn(),
}));

import { getLabels, createLabel } from "@/lib/db/models/label";

const mockCtx: GraphQLContext = { userId: "user123" };

describe("label resolvers", () => {
  beforeEach(() => jest.clearAllMocks());

  it("labels query returns array from getLabels", async () => {
    (getLabels as jest.Mock).mockResolvedValue(["food", "transport"]);
    const result = await labelResolvers.Query.labels({}, {}, mockCtx);
    expect(result).toEqual(["food", "transport"]);
    expect(getLabels).toHaveBeenCalledWith("user123");
  });

  it("createLabel rejects empty name without calling db", async () => {
    const result = await labelResolvers.Mutation.createLabel({}, { name: "  " }, mockCtx);
    expect(result).toBe(false);
    expect(createLabel).not.toHaveBeenCalled();
  });

  it("createLabel calls createLabel with userId and name", async () => {
    (createLabel as jest.Mock).mockResolvedValue(true);
    await labelResolvers.Mutation.createLabel({}, { name: "food" }, mockCtx);
    expect(createLabel).toHaveBeenCalledWith("user123", "food");
  });

  it("throws Unauthorized when userId is null", async () => {
    await expect(
      labelResolvers.Query.labels({}, {}, { userId: null })
    ).rejects.toThrow("Unauthorized");
  });
});
