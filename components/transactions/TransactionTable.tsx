"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Trash2 } from "lucide-react";
import { useMutation } from "@apollo/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DELETE_TRANSACTION,
  ADD_LABEL_TO_TRANSACTION,
  REMOVE_LABEL_FROM_TRANSACTION,
} from "@/lib/graphql/operations";

interface Transaction {
  id: string;
  amount: number;
  date: string;
  receiver: string;
  source: string;
  utr: string;
  bank?: string;
  labels: string[];
}

function formatAccountSource(source: string): string {
  const digits = source.replace(/\D/g, "");
  if (!digits || source === "unknown") return "—";
  const last4 = digits.slice(-4).padStart(4, "0");
  return `**** **** **${last4.slice(0, 2)} ${last4.slice(2)}`;
}

interface TransactionTableProps {
  transactions: Transaction[];
  labels: string[];
  loading: boolean;
  refetch: () => void;
}

const NO_LABEL = "__none__";

export function TransactionTable({
  transactions,
  labels,
  loading,
  refetch,
}: TransactionTableProps) {
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteTx, { loading: deleting }] = useMutation(DELETE_TRANSACTION);
  const [addLabel] = useMutation(ADD_LABEL_TO_TRANSACTION);
  const [removeLabel] = useMutation(REMOVE_LABEL_FROM_TRANSACTION);

  const confirmDelete = async () => {
    if (!deleteId) return;
    await deleteTx({ variables: { id: deleteId } });
    setDeleteId(null);
    refetch();
  };

  const handleSetLabel = async (tx: Transaction, newValue: string) => {
    if (newValue === NO_LABEL) {
      if (tx.labels[0]) {
        await removeLabel({ variables: { transactionId: tx.id, label: tx.labels[0] } });
      }
    } else {
      await addLabel({ variables: { transactionId: tx.id, label: newValue } });
    }
    refetch();
  };

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (!transactions.length) {
    return (
      <div className="text-center py-16 text-muted-foreground text-sm">
        No transactions found. Use the Sync button to import from Gmail.
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-nowrap">Date</TableHead>
              <TableHead>Payee</TableHead>
              <TableHead className="hidden sm:table-cell">Source</TableHead>
              <TableHead className="text-right whitespace-nowrap">Amount</TableHead>
              <TableHead>Label</TableHead>
              <TableHead className="hidden md:table-cell">UTR</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((tx) => (
              <TableRow key={tx.id}>
                <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                  {format(new Date(tx.date + "T00:00:00"), "dd MMM yyyy")}
                </TableCell>
                <TableCell className="font-medium text-sm max-w-[160px] truncate">
                  {tx.receiver}
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-medium">{tx.bank ?? "Bank"}</span>
                    <span className="text-xs text-muted-foreground font-mono tracking-wide">
                      {formatAccountSource(tx.source)}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right font-medium text-sm tabular-nums whitespace-nowrap">
                  ₹{tx.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell>
                  <Select
                    value={tx.labels[0] ?? NO_LABEL}
                    onValueChange={(val) => handleSetLabel(tx, val)}
                  >
                    <SelectTrigger className="h-7 w-36 text-xs">
                      <SelectValue placeholder="No label" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_LABEL} className="text-xs text-muted-foreground">
                        No label
                      </SelectItem>
                      {labels.map((l) => (
                        <SelectItem key={l} value={l} className="text-xs">
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground font-mono">
                  {tx.utr}
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => setDeleteId(tx.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete transaction?</DialogTitle>
            <DialogDescription>
              This permanently removes the transaction and cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
