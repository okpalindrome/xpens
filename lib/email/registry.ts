import type { EmailParser } from "@/lib/email/types";
import { HDFCParser } from "@/lib/email/parsers/hdfc";

const parsers: EmailParser[] = [HDFCParser];

export function getParser(sender: string, subject: string): EmailParser | null {
  return (
    parsers.find(
      (p) =>
        sender.toLowerCase().includes(p.sender.toLowerCase()) &&
        p.subjectPattern.test(subject)
    ) ?? null
  );
}

export function getParsers(): EmailParser[] {
  return [...parsers];
}

// Register a new bank parser at runtime
export function registerParser(parser: EmailParser): void {
  parsers.push(parser);
}
