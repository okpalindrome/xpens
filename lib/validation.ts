import { GraphQLError } from "graphql";

// YYYY-MM-DD with basic calendar sanity
export const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export function isValidDate(s: string): boolean {
  return DATE_RE.test(s);
}

// Gmail message IDs are base64url-safe alphanumeric strings
const TX_ID_RE = /^[A-Za-z0-9_-]{6,64}$/;

function badInput(msg: string): never {
  throw new GraphQLError(msg, { extensions: { code: "BAD_USER_INPUT" } });
}

export function validateDate(value: string | undefined | null, field: string): string {
  if (!value || typeof value !== "string") badInput(`${field} is required`);
  const trimmed = value.trim();
  if (!DATE_RE.test(trimmed)) badInput(`${field} must be a valid date (YYYY-MM-DD)`);
  return trimmed;
}

export function validateOptionalDate(value: string | undefined | null, field: string): string | undefined {
  if (!value) return undefined;
  return validateDate(value, field);
}

export function validateLabel(name: string | undefined | null): string {
  if (!name || typeof name !== "string") badInput("Label name is required");
  const trimmed = name.trim();
  if (!trimmed) badInput("Label name cannot be empty");
  if (trimmed.length > 50) badInput("Label name must be 50 characters or fewer");
  // Block characters that could be dangerous in any downstream context
  if (/[<>"'`\\;|&${}()\[\]\^]/.test(trimmed)) badInput("Label name contains invalid characters");
  return trimmed;
}

export function validateSearch(value: string | undefined | null): string | undefined {
  if (!value) return undefined;
  if (typeof value !== "string") badInput("Search must be a string");
  if (value.length > 200) badInput("Search query is too long (max 200 characters)");
  return value.trim() || undefined;
}

export function validateTransactionId(id: string | undefined | null): string {
  if (!id || typeof id !== "string") badInput("Transaction ID is required");
  const trimmed = id.trim();
  if (!TX_ID_RE.test(trimmed)) badInput("Invalid transaction ID format");
  return trimmed;
}
