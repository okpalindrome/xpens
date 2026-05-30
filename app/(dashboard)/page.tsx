"use client";

import { useState } from "react";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { SpendingChart } from "@/components/dashboard/SpendingChart";
import { CategoryTotals } from "@/components/dashboard/CategoryTotals";
import { LinkedAccounts } from "@/components/dashboard/LinkedAccounts";
import { cn } from "@/lib/utils";

const RANGES = [
  { label: "Monthly", days: 30 },
  { label: "Quarterly", days: 90 },
  { label: "6 Months", days: 180 },
  { label: "Year", days: 365 },
] as const;

export default function DashboardPage() {
  const [rangeIdx, setRangeIdx] = useState(0);
  const { days, label } = RANGES[rangeIdx];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Your spending overview</p>
        </div>
        <LinkedAccounts />
      </div>

      <StatsCards />

      {/* Range selector */}
      <div className="flex gap-1 rounded-md border w-fit p-1">
        {RANGES.map(({ label: l }, i) => (
          <button
            key={l}
            onClick={() => setRangeIdx(i)}
            className={cn(
              "px-3 py-1 text-xs rounded font-medium transition-colors",
              i === rangeIdx
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {l}
          </button>
        ))}
      </div>

      <SpendingChart days={days} label={label} />
      <CategoryTotals days={days} label={label} />
    </div>
  );
}
