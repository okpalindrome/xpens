"use client";

import { useQuery } from "@apollo/client";
import {
  format,
  subDays,
  addDays,
  eachWeekOfInterval,
  eachMonthOfInterval,
} from "date-fns";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { GET_SPENDING } from "@/lib/graphql/operations";

const BLUE = "hsl(217, 91%, 60%)";

interface SpendingPoint {
  date: string;
  total: number;
}

interface Props {
  days: number;
  label: string;
}

function buildChartData(raw: SpendingPoint[], days: number) {
  const today = new Date();
  const start = subDays(today, days - 1);
  const dataMap = new Map(raw.map((p) => [p.date, p.total]));

  if (days <= 30) {
    return Array.from({ length: days }, (_, i) => {
      const d = addDays(start, i);
      return {
        date: format(d, "MMM d"),
        total: dataMap.get(format(d, "yyyy-MM-dd")) ?? 0,
      };
    });
  }

  if (days <= 180) {
    // Weekly buckets
    const weeks = eachWeekOfInterval({ start, end: today }, { weekStartsOn: 1 });
    return weeks.map((weekStart) => {
      let total = 0;
      for (let i = 0; i < 7; i++) {
        const d = addDays(weekStart, i);
        if (d > today) break;
        total += dataMap.get(format(d, "yyyy-MM-dd")) ?? 0;
      }
      return { date: format(weekStart, "MMM d"), total };
    });
  }

  // Monthly buckets for year
  const months = eachMonthOfInterval({ start, end: today });
  return months.map((monthStart) => {
    let total = 0;
    let d = monthStart < start ? start : monthStart;
    while (format(d, "yyyy-MM") === format(monthStart, "yyyy-MM") && d <= today) {
      total += dataMap.get(format(d, "yyyy-MM-dd")) ?? 0;
      d = addDays(d, 1);
    }
    return { date: format(monthStart, "MMM yyyy"), total };
  });
}

export function SpendingChart({ days, label }: Props) {
  const today = new Date();
  const endDate = format(today, "yyyy-MM-dd");
  const startDate = format(subDays(today, days - 1), "yyyy-MM-dd");

  const { data, loading } = useQuery(GET_SPENDING, {
    variables: { startDate, endDate },
  });

  const chartData = buildChartData(data?.spendingOverTime ?? [], days);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Spending — {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-[220px] w-full" />
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={BLUE} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={BLUE} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `₹${v}`}
                domain={[0, "auto"]}
              />
              <Tooltip
                formatter={(value) => [
                  `₹${Number(value ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
                  "Spent",
                ]}
                contentStyle={{
                  backgroundColor: "hsl(var(--background))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                  fontSize: 12,
                  color: "hsl(var(--foreground))",
                }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke={BLUE}
                strokeWidth={2}
                fill="url(#blueGrad)"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
