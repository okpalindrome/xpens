"use client";

import { useQuery } from "@apollo/client";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { GET_TRANSACTIONS } from "@/lib/graphql/operations";

interface Transaction {
  source: string;
  bank?: string;
}

function formatAccountSource(source: string): string {
  const digits = source.replace(/\D/g, "");
  if (!digits || source === "unknown") return "—";
  const last4 = digits.slice(-4).padStart(4, "0");
  return `**** **${last4.slice(0, 2)} ${last4.slice(2)}`;
}

export function LinkedAccounts() {
  const startDate = format(startOfMonth(new Date()), "yyyy-MM-dd");
  const endDate = format(endOfMonth(new Date()), "yyyy-MM-dd");

  const { data, loading } = useQuery(GET_TRANSACTIONS, {
    variables: { startDate, endDate },
  });

  const transactions: Transaction[] = data?.transactions ?? [];
  const accounts = [
    ...new Map(
      transactions
        .filter((t) => t.source && t.source !== "unknown")
        .map((t) => [`${t.bank}:${t.source}`, t])
    ).values(),
  ];

  if (loading) return <Skeleton className="h-9 w-52" />;
  if (!accounts.length) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {accounts.map((t) => (
        <div
          key={`${t.bank}:${t.source}`}
          className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-1.5"
        >
          <div className="flex flex-col leading-tight">
            <span className="text-xs font-semibold">{t.bank ?? "Bank"}</span>
            <span className="text-xs text-muted-foreground font-mono tracking-wide">
              {formatAccountSource(t.source)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
