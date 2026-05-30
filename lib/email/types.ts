export interface EmailHeaders {
  messageId: string;
  date: string; // YYYY-MM-DD
}

export interface ParsedTransaction {
  messageId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  source: string;
  receiver: string;
  utr: string;
}

export interface EmailParser {
  sender: string;
  subjectPattern: RegExp;
  subjectQuery?: string; // plain-text snippet used in Gmail search query
  bankName: string;      // display name shown in the UI
  parse(htmlBody: string, headers: EmailHeaders): ParsedTransaction | null;
}
