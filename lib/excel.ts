import * as XLSX from "xlsx";
import { format } from "date-fns";

export interface ExportTransaction {
  id: string;
  amount: number;
  date: string;
  receiver: string;
  source: string;
  utr: string;
  bank?: string;
  labels: string[];
}

function formatAccount(source: string): string {
  const digits = source.replace(/\D/g, "");
  if (!digits || source === "unknown") return "—";
  const last4 = digits.slice(-4).padStart(4, "0");
  return `**** **** **${last4.slice(0, 2)} ${last4.slice(2)}`;
}

function formatDateRange(startDate: string, endDate: string): string {
  const start = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");
  return `${format(start, "d MMMM, yyyy")} to ${format(end, "d MMMM, yyyy")}`;
}

function setCellStyle(
  ws: XLSX.WorkSheet,
  cellRef: string,
  style: Record<string, unknown>
) {
  if (!ws[cellRef]) ws[cellRef] = { t: "s", v: "" };
  ws[cellRef].s = style;
}

const BOLD = { font: { bold: true } };
const HEADER_STYLE = { font: { bold: true }, fill: { fgColor: { rgb: "F4F4F5" } } };

export function downloadTransactionsExcel(
  transactions: ExportTransaction[],
  startDate: string,
  endDate: string
) {
  const wb = XLSX.utils.book_new();

  // ── Overview sheet ────────────────────────────────────────────────────────
  const labelTotals: Record<string, number> = {};
  for (const tx of transactions) {
    const label = tx.labels[0]?.trim() || "Miscellaneous";
    labelTotals[label] = (labelTotals[label] ?? 0) + tx.amount;
  }

  const grandTotal = Object.values(labelTotals).reduce((s, v) => s + v, 0);

  const sortedLabels = Object.entries(labelTotals).sort(([a, va], [b, vb]) => {
    if (a === "Miscellaneous") return 1;
    if (b === "Miscellaneous") return -1;
    return vb - va; // descending by amount
  });

  const overviewRows: (string | number)[][] = [
    ["Date Range", formatDateRange(startDate, endDate)],
    [],
    ["Category", "Amount (₹)"],
    ...sortedLabels.map(([label, total]) => [label, total]),
    [],
    ["Total", grandTotal],
  ];

  const wsOverview = XLSX.utils.aoa_to_sheet(overviewRows);
  wsOverview["!cols"] = [{ wch: 22 }, { wch: 28 }];

  // Style header cells
  setCellStyle(wsOverview, "A1", BOLD);
  setCellStyle(wsOverview, "A3", HEADER_STYLE);
  setCellStyle(wsOverview, "B3", HEADER_STYLE);
  const totalRow = overviewRows.length; // 1-indexed
  setCellStyle(wsOverview, `A${totalRow}`, BOLD);
  setCellStyle(wsOverview, `B${totalRow}`, BOLD);

  XLSX.utils.book_append_sheet(wb, wsOverview, "Overview");

  // ── Transactions sheet ────────────────────────────────────────────────────
  const headers = ["Date", "Payee", "Account", "UTR", "Label", "Amount (₹)"];

  const rows = transactions.map((tx) => [
    format(new Date(tx.date + "T00:00:00"), "dd MMM yyyy"),
    tx.receiver,
    formatAccount(tx.source),
    tx.utr,
    tx.labels[0] ?? "—",
    tx.amount,
  ]);

  const wsTransactions = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  wsTransactions["!cols"] = [
    { wch: 14 }, // Date
    { wch: 32 }, // Payee
    { wch: 22 }, // Account
    { wch: 22 }, // UTR
    { wch: 20 }, // Label
    { wch: 14 }, // Amount
  ];

  // Style header row
  headers.forEach((_, i) => {
    const ref = XLSX.utils.encode_cell({ r: 0, c: i });
    setCellStyle(wsTransactions, ref, HEADER_STYLE);
  });

  XLSX.utils.book_append_sheet(wb, wsTransactions, "Transactions");

  const fileName = `xpens-${startDate}-to-${endDate}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
