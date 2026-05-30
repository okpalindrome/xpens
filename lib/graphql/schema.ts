export const typeDefs = `#graphql
  type Transaction {
    id: String!
    amount: Float!
    date: String!
    source: String!
    receiver: String!
    utr: String!
    bank: String
    labels: [String!]!
  }

  type SpendingPoint {
    date: String!
    total: Float!
  }

  type CategoryTotal {
    label: String!
    total: Float!
  }

  type SyncResult {
    added: Int!
    skipped: Int!
    errors: Int!
  }

  type Query {
    transactions(
      startDate: String
      endDate: String
      label: String
      search: String
    ): [Transaction!]!

    labels: [String!]!

    spendingOverTime(startDate: String!, endDate: String!): [SpendingPoint!]!

    categoryTotals(startDate: String!, endDate: String!): [CategoryTotal!]!
  }

  type Mutation {
    deleteTransaction(id: String!): Boolean!

    createLabel(name: String!): Boolean!
    renameLabel(oldName: String!, newName: String!): Boolean!
    deleteLabel(name: String!): Boolean!

    addLabelToTransaction(transactionId: String!, label: String!): Boolean!
    removeLabelFromTransaction(transactionId: String!, label: String!): Boolean!

    syncEmails(startDate: String!, endDate: String!): SyncResult!
  }
`;
