import { gql } from "@apollo/client";

export const GET_TRANSACTIONS = gql`
  query GetTransactions(
    $startDate: String
    $endDate: String
    $label: String
    $search: String
  ) {
    transactions(
      startDate: $startDate
      endDate: $endDate
      label: $label
      search: $search
    ) {
      id
      amount
      date
      source
      receiver
      utr
      bank
      labels
    }
  }
`;

export const GET_LABELS = gql`
  query GetLabels {
    labels
  }
`;

export const GET_SPENDING = gql`
  query GetSpending($startDate: String!, $endDate: String!) {
    spendingOverTime(startDate: $startDate, endDate: $endDate) {
      date
      total
    }
  }
`;

export const DELETE_TRANSACTION = gql`
  mutation DeleteTransaction($id: String!) {
    deleteTransaction(id: $id)
  }
`;

export const CREATE_LABEL = gql`
  mutation CreateLabel($name: String!) {
    createLabel(name: $name)
  }
`;

export const RENAME_LABEL = gql`
  mutation RenameLabel($oldName: String!, $newName: String!) {
    renameLabel(oldName: $oldName, newName: $newName)
  }
`;

export const DELETE_LABEL = gql`
  mutation DeleteLabel($name: String!) {
    deleteLabel(name: $name)
  }
`;

export const ADD_LABEL_TO_TRANSACTION = gql`
  mutation AddLabel($transactionId: String!, $label: String!) {
    addLabelToTransaction(transactionId: $transactionId, label: $label)
  }
`;

export const REMOVE_LABEL_FROM_TRANSACTION = gql`
  mutation RemoveLabel($transactionId: String!, $label: String!) {
    removeLabelFromTransaction(transactionId: $transactionId, label: $label)
  }
`;

export const GET_CATEGORY_TOTALS = gql`
  query GetCategoryTotals($startDate: String!, $endDate: String!) {
    categoryTotals(startDate: $startDate, endDate: $endDate) {
      label
      total
    }
  }
`;

export const SYNC_EMAILS = gql`
  mutation SyncEmails($startDate: String!, $endDate: String!) {
    syncEmails(startDate: $startDate, endDate: $endDate) {
      added
      skipped
      errors
    }
  }
`;
