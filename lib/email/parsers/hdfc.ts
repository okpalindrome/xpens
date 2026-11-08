import type { EmailHeaders, EmailParser, ParsedTransaction } from "@/lib/email/types";

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseHDFCEmail(
  html: string,
  headers: EmailHeaders
): ParsedTransaction | null {
  const text = stripHtml(html);

  // "Rs.43.00 is debited from your account..."
  const amountMatch = text.match(/Rs\.(\d+(?:\.\d+)?)\s+is\s+debited/i);
  if (!amountMatch) return null;

  // "towards VPA Q091387852@ybl (SATHISH POOJARY)"
  const receiverMatch = text.match(/towards?\s+VPA\s+\S+\s+\((.*?)\)\s+on\s+\d{2}-\d{2}-\d{2,4}/i);

  // "account ending 4141" or legacy "a/c XXXX4141"
  const sourceMatch =
    text.match(/account\s+ending\s+(\d+)/i) ||
    text.match(/a\/c(?:\s+no\.?)?\s+(?:XXXX|XX)?(\d{4,})/i) ||
    text.match(/account\s+(?:XXXX)?(\d{4,})/i);

  // "UPI transaction reference no.: 194321250791"
  const utrMatch =
    text.match(/UPI\s+transaction\s+reference\s+no\.\s*[:\s]+(\d+)/i) ||
    text.match(/(?:UPI\s+Ref(?:erence)?\s+number\s+is|Ref\s+No\.?)\s+(\d+)/i);

  // Date is "28-05-26" (DD-MM-YY) or "28-05-2026" (DD-MM-YYYY)
  const dateMatch = text.match(/on\s+(\d{2}-\d{2}-\d{2,4})/i);

  let parsedDate = headers.date;
  if (dateMatch?.[1]) {
    const parts = dateMatch[1].split("-");
    const dd = parts[0], mm = parts[1];
    const yyyy = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
    parsedDate = `${yyyy}-${mm}-${dd}`;
  }

  return {
    messageId: headers.messageId,
    amount: parseFloat(amountMatch[1]),
    date: parsedDate,
    source: sourceMatch?.[1] ?? "unknown",
    receiver: receiverMatch?.[1] ?? "unknown",
    utr: utrMatch?.[1] ?? "unknown",
  };
}

export const HDFCParser: EmailParser = {
  sender: "alerts@hdfcbank.bank.in",
  subjectPattern: /❗\s*you have done a upi txn/i,
  subjectQuery: "You have done a UPI txn",
  bankName: "HDFC Bank",
  parse: parseHDFCEmail,
};
