"use client";

import { useQuery } from "@apollo/client";
import { format, subDays } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { GET_CATEGORY_TOTALS } from "@/lib/graphql/operations";

const fmt = (n: number) =>
  `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

interface Props {
  days: number;
  label: string;
}

export function CategoryTotals({ days, label }: Props) {
  const endDate = format(new Date(), "yyyy-MM-dd");
  const startDate = format(subDays(new Date(), days - 1), "yyyy-MM-dd");

  const { data, loading } = useQuery(GET_CATEGORY_TOTALS, {
    variables: { startDate, endDate },
  });

  const totals: { label: string; total: number }[] = data?.categoryTotals ?? [];

  if (!loading && totals.length === 0) return null;

  const max = totals[0]?.total ?? 1;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Spending by category — {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <ul className="space-y-3">
            {totals.map(({ label: cat, total }) => (
              <li key={cat} className="flex items-center gap-3">
                <span className="w-28 shrink-0 text-sm truncate">{cat}</span>
                <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                  <div
                    className="h-2 rounded-full bg-foreground"
                    style={{ width: `${(total / max) * 100}%` }}
                  />
                </div>
                <span className="w-24 shrink-0 text-sm text-right tabular-nums">
                  {fmt(total)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
