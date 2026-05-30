import { getDb } from "@/lib/db/mongodb";

export interface Transaction {
  _id: string; // Gmail message ID used as unique key to prevent duplicate processing
  userId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  source: string;
  receiver: string;
  utr: string;
  bank?: string;
  labels: string[];
  createdAt: Date;
}

const QUERY_TIMEOUT_MS = 10_000;

export async function getTransactions(
  userId: string,
  filters: {
    startDate?: string;
    endDate?: string;
    label?: string;
    search?: string;
  }
) {
  const db = await getDb();
  const query: Record<string, unknown> = { userId };

  if (filters.startDate || filters.endDate) {
    const dateFilter: Record<string, string> = {};
    if (filters.startDate) dateFilter.$gte = filters.startDate;
    if (filters.endDate) dateFilter.$lte = filters.endDate;
    query.date = dateFilter;
  }

  if (filters.label) {
    query.labels = filters.label;
  }

  if (filters.search) {
    const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rx = new RegExp(escaped, "i");
    query.$or = [{ receiver: rx }, { utr: rx }, { source: rx }];
  }

  return db
    .collection<Transaction>("transactions")
    .find(query, { maxTimeMS: QUERY_TIMEOUT_MS })
    .sort({ date: -1, createdAt: -1 })
    .toArray();
}

export async function upsertTransaction(tx: Transaction): Promise<boolean> {
  // Sanity-check parsed amount — must be a finite positive number
  if (!Number.isFinite(tx.amount) || tx.amount <= 0 || tx.amount > 10_000_000) {
    return false;
  }
  const db = await getDb();
  const result = await db
    .collection<Transaction>("transactions")
    .updateOne({ _id: tx._id, userId: tx.userId }, { $setOnInsert: tx }, { upsert: true });
  return result.upsertedCount > 0;
}

export async function deleteTransaction(id: string, userId: string): Promise<boolean> {
  const db = await getDb();
  const result = await db
    .collection<Transaction>("transactions")
    .deleteOne({ _id: id, userId }, { maxTimeMS: QUERY_TIMEOUT_MS });
  return result.deletedCount === 1;
}

export async function getCategoryTotals(
  userId: string,
  startDate: string,
  endDate: string
): Promise<{ label: string; total: number }[]> {
  const db = await getDb();
  return db
    .collection<Transaction>("transactions")
    .aggregate(
      [
        {
          $match: {
            userId,
            date: { $gte: startDate, $lte: endDate },
            "labels.0": { $exists: true },
          },
        },
        { $unwind: "$labels" },
        { $group: { _id: "$labels", total: { $sum: "$amount" } } },
        { $sort: { total: -1 } },
        { $project: { _id: 0, label: "$_id", total: 1 } },
      ],
      { maxTimeMS: QUERY_TIMEOUT_MS }
    )
    .toArray() as Promise<{ label: string; total: number }[]>;
}

export async function getSpendingByDate(
  userId: string,
  startDate: string,
  endDate: string
): Promise<{ date: string; total: number }[]> {
  const db = await getDb();
  return db
    .collection<Transaction>("transactions")
    .aggregate(
      [
        { $match: { userId, date: { $gte: startDate, $lte: endDate } } },
        { $group: { _id: "$date", total: { $sum: "$amount" } } },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, date: "$_id", total: 1 } },
      ],
      { maxTimeMS: QUERY_TIMEOUT_MS }
    )
    .toArray() as Promise<{ date: string; total: number }[]>;
}
