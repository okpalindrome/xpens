"use client";

import { useState } from "react";
import { useQuery, useLazyQuery } from "@apollo/client";
import { format, subDays } from "date-fns";
import { Download, Calendar as CalIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { TransactionTable } from "@/components/transactions/TransactionTable";
import { TransactionFilters, type FiltersState } from "@/components/transactions/TransactionFilters";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { GET_TRANSACTIONS, GET_LABELS } from "@/lib/graphql/operations";
import { downloadTransactionsExcel } from "@/lib/excel";

export default function TransactionsPage() {
  const [filters, setFilters] = useState<FiltersState>({
    search: "",
    label: "",
    dateRange: undefined as DateRange | undefined,
  });

  const [showDownloadDialog, setShowDownloadDialog] = useState(false);
  const [dlRange, setDlRange] = useState<DateRange | undefined>();

  const startDate = filters.dateRange?.from
    ? format(filters.dateRange.from, "yyyy-MM-dd")
    : format(subDays(new Date(), 30), "yyyy-MM-dd");

  const endDate = filters.dateRange?.to
    ? format(filters.dateRange.to, "yyyy-MM-dd")
    : format(new Date(), "yyyy-MM-dd");

  const { data, loading, refetch } = useQuery(GET_TRANSACTIONS, {
    variables: { startDate, endDate, label: filters.label || undefined, search: filters.search || undefined },
  });

  const { data: labelsData } = useQuery(GET_LABELS);
  const transactions = data?.transactions ?? [];
  const count = transactions.length;

  const [fetchForExport, { loading: exporting }] = useLazyQuery(GET_TRANSACTIONS);

  const openDownloadDialog = () => {
    setDlRange(filters.dateRange ?? {
      from: subDays(new Date(), 30),
      to: new Date(),
    });
    setShowDownloadDialog(true);
  };

  const handleDownload = async () => {
    const dlStart = dlRange?.from ? format(dlRange.from, "yyyy-MM-dd") : startDate;
    const dlEnd = dlRange?.to ? format(dlRange.to, "yyyy-MM-dd") : endDate;
    const { data: exportData } = await fetchForExport({
      variables: { startDate: dlStart, endDate: dlEnd },
    });
    const txs = exportData?.transactions ?? [];
    if (txs.length) downloadTransactionsExcel(txs, dlStart, dlEnd);
    setShowDownloadDialog(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Transactions</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {loading ? "Loading…" : `${count} transaction${count !== 1 ? "s" : ""}`}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={openDownloadDialog}
          disabled={loading}
          className="gap-2 shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Download</span>
        </Button>
      </div>

      <TransactionFilters labels={labelsData?.labels ?? []} onChange={setFilters} />
      <TransactionTable
        transactions={transactions}
        labels={labelsData?.labels ?? []}
        loading={loading}
        refetch={refetch}
      />

      <Dialog open={showDownloadDialog} onOpenChange={setShowDownloadDialog}>
        <DialogContent className="w-auto max-w-none">
          <DialogHeader className="pr-6">
            <DialogTitle>Select date range to download</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CalIcon className="h-4 w-4" />
              {dlRange?.from && dlRange?.to
                ? `${format(dlRange.from, "d MMM yyyy")} – ${format(dlRange.to, "d MMM yyyy")}`
                : dlRange?.from
                ? format(dlRange.from, "d MMM yyyy")
                : "Pick a range"}
            </div>
            <Calendar
              mode="range"
              selected={dlRange}
              onSelect={setDlRange}
              numberOfMonths={1}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDownloadDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleDownload}
              disabled={exporting || !dlRange?.from || !dlRange?.to}
            >
              {exporting ? "Exporting…" : "Download"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
