"use client";

import { useQuery } from "@apollo/client";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { GET_TRANSACTIONS } from "@/lib/graphql/operations";

interface Transaction {
  amount: number;
  receiver: string;
}

export function StatsCards() {
  const startDate = format(startOfMonth(new Date()), "yyyy-MM-dd");
  const endDate = format(endOfMonth(new Date()), "yyyy-MM-dd");

  const { data, loading } = useQuery(GET_TRANSACTIONS, {
    variables: { startDate, endDate },
  });

  const transactions: Transaction[] = data?.transactions ?? [];
  const totalSpent = transactions.reduce((sum, t) => sum + t.amount, 0);
  const count = transactions.length;
  const largest = count ? Math.max(...transactions.map((t) => t.amount)) : 0;
  const topPayee = count
    ? (Object.entries(
        transactions.reduce((acc: Record<string, number>, t) => {
          acc[t.receiver] = (acc[t.receiver] ?? 0) + t.amount;
          return acc;
        }, {})
      ).sort(([, a], [, b]) => b - a)[0]?.[0] ?? "—")
    : "—";

  const fmt = (n: number) =>
    `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const stats = [
    { title: "Spent this month", value: fmt(totalSpent) },
    { title: "Transactions", value: count.toString() },
    { title: "Largest transaction", value: fmt(largest) },
    { title: "Top payee", value: topPayee },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map(({ title, value }) => (
        <Card key={title}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-7 w-24" />
            ) : (
              <p className="text-2xl font-semibold tracking-tight truncate">{value}</p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
