/* eslint-disable @typescript-eslint/no-explicit-any */
import { google } from "googleapis";
import { getParser, getParsers } from "@/lib/email/registry";
import { upsertTransaction } from "@/lib/db/models/transaction";
import { getUserTokens, upsertUserTokens } from "@/lib/db/models/user";
import { isValidDate } from "@/lib/validation";

// Re-encode a validated YYYY-MM-DD string to Gmail's after:/before: format (YYYY/MM/DD)
function toGmailDate(iso: string): string {
  return iso.replace(/-/g, "/");
}

function base64Decode(data: string): string {
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString(
    "utf-8"
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getMessageBody(payload: any): string | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function extractFromParts(parts: any[]): string | null {
    for (const part of parts) {
      if (part.parts) {
        const found = extractFromParts(part.parts);
        if (found) return found;
      }
      if (part.mimeType === "text/html" && part.body?.data) {
        return base64Decode(part.body.data);
      }
    }
    return null;
  }

  if (payload.parts) return extractFromParts(payload.parts);
  if (payload.body?.data) {
    const decoded = base64Decode(payload.body.data);
    if (payload.mimeType === "text/html") return decoded;
  }
  return null;
}

export async function syncEmails(
  userId: string,
  startDate: string,
  endDate: string
): Promise<{ added: number; skipped: number; errors: number }> {
  // Dates must already be YYYY-MM-DD (validated by the resolver) but double-check
  // here as a defence-in-depth measure before they're interpolated into a Gmail query.
  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    throw new Error("Invalid date range");
  }

  const tokenDoc = await getUserTokens(userId);
  if (!tokenDoc) throw new Error("Gmail not connected");

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID!,
    process.env.GOOGLE_CLIENT_SECRET!
  );
  oauth2Client.setCredentials({
    access_token: tokenDoc.accessToken as string,
    refresh_token: (tokenDoc.refreshToken as string) ?? undefined,
  });

  oauth2Client.on("tokens", async (tokens) => {
    if (tokens.access_token) {
      await upsertUserTokens(userId, tokens.access_token, tokens.refresh_token ?? null);
    }
  });

  const gmail = google.gmail({ version: "v1", auth: oauth2Client });
  const after = toGmailDate(startDate);
  // Gmail's before: is exclusive — shift +1 day so today's emails are included
  const endPlusOne = new Date(endDate + "T00:00:00Z");
  endPlusOne.setUTCDate(endPlusOne.getUTCDate() + 1);
  const before = toGmailDate(endPlusOne.toISOString().slice(0, 10));

  // Build the Gmail search query from registered parsers — no hardcoding
  const allParsers = getParsers();
  const senderFilter =
    allParsers.length === 1
      ? `from:${allParsers[0].sender}`
      : `(${allParsers.map((p) => `from:${p.sender}`).join(" OR ")})`;
  // Include subject only when there is a single parser with a subjectQuery
  const subjectFilter =
    allParsers.length === 1 && allParsers[0].subjectQuery
      ? ` subject:"${allParsers[0].subjectQuery}"`
      : "";
  const query = `${senderFilter}${subjectFilter} after:${after} before:${before}`;

  const listRes = await gmail.users.messages.list({
    userId: "me",
    labelIds: ["INBOX"],
    q: query,
    maxResults: 500,
  });

  const messages = listRes.data.messages ?? [];
  let added = 0,
    skipped = 0,
    errors = 0;

  for (const msg of messages) {
    try {
      const full = await gmail.users.messages.get({
        userId: "me",
        id: msg.id!,
        format: "full",
      });

      const headers = full.data.payload?.headers ?? [];
      const subject =
        headers.find((h) => h.name?.toLowerCase() === "subject")?.value ?? "";
      const from =
        headers.find((h) => h.name?.toLowerCase() === "from")?.value ?? "";
      const dateHeader =
        headers.find((h) => h.name?.toLowerCase() === "date")?.value ?? "";

      const parser = getParser(from, subject);
      if (!parser) {
        skipped++;
        continue;
      }

      const msgDate = dateHeader
        ? new Date(dateHeader).toISOString().slice(0, 10)
        : startDate;

      const html = getMessageBody(full.data.payload!);
      if (!html) {
        errors++;
        continue;
      }

      const parsed = parser.parse(html, { messageId: msg.id!, date: msgDate });
      if (!parsed) {
        errors++;
        continue;
      }

      const isNew = await upsertTransaction({
        _id: parsed.messageId,
        userId,
        amount: parsed.amount,
        date: parsed.date,
        source: parsed.source,
        receiver: parsed.receiver,
        utr: parsed.utr,
        bank: parser.bankName,
        labels: [],
        createdAt: new Date(),
      });

      isNew ? added++ : skipped++;
    } catch {
      errors++;
    }
  }

  return { added, skipped, errors };
}
