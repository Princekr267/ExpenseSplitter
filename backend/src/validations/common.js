import { z } from 'zod';

/**
 * Shared validation primitives for Expense Splitter.
 *
 * The frontend already validates its forms, but API calls can bypass the
 * frontend entirely, so the backend enforces the same rules itself. Every
 * schema here rejects bad input with a 400 VALIDATION_ERROR through the
 * existing `validate` middleware — no response-format changes.
 */

/**
 * Money is stored as integer paise. The cap (₹1,00,00,000 = ₹1 crore) sits
 * far above any realistic single bill or payment while staying safely
 * below the PostgreSQL integer ceiling (2,147,483,647 paise ≈ ₹2.14 crore),
 * so a crafted value can never overflow the column.
 */
export const MAX_AMOUNT_PAISE = 1000000000;

/** Positive integer paise within the sane cap. */
export function amountSchema(message = 'Amount must be a positive integer in paise') {
  return z
    .number()
    .int('Amount must be a whole number of paise')
    .positive(message)
    .max(MAX_AMOUNT_PAISE, 'Amount exceeds the maximum allowed (₹1,00,00,000)');
}

/**
 * True for strings the backend can safely pass to `new Date(...)`.
 * Date-only values (YYYY-MM-DD) get a strict calendar check so impossible
 * dates such as 2026-02-30 are rejected instead of rolling over; anything
 * else must parse to a finite timestamp.
 */
export function isValidDateString(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 64) return false;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    );
  }
  return Number.isFinite(Date.parse(value));
}

/** A required valid date string. */
export const dateStringSchema = z
  .string()
  .trim()
  .min(1, 'Date is required')
  .max(64, 'Date is too long')
  .refine(isValidDateString, { message: 'Date must be a valid date' });

/** An optional valid date string (absent means "use today"). */
export const optionalDateStringSchema = dateStringSchema.optional();

/** The only categories the app knows (see AddExpenseModal / GroupDetailPage). */
export const EXPENSE_CATEGORIES = ['cab', 'bus', 'food', 'movie', 'others'];

export const expenseCategorySchema = z.enum(EXPENSE_CATEGORIES, {
  errorMap: () => ({ message: 'Category must be one of: cab, bus, food, movie, others' }),
});

/**
 * Bill statuses a client may set when creating or editing a bill. 'Cleared'
 * is deliberately excluded: it is a system state set only by the host-only
 * clear endpoint, which also stores the cleared amount and closes pending
 * payment requests — a raw [status:Cleared] tag must never fake that.
 */
export const EXPENSE_STATUSES = ['Pending', 'Half Paid', 'Paid'];

export const expenseStatusSchema = z.enum(EXPENSE_STATUSES, {
  errorMap: () => ({ message: 'Status must be one of: Pending, Half Paid, Paid' }),
});

/**
 * Params schema for opaque single-use tokens/codes in the URL
 * (invite codes, share tokens). They are looked up by hash, so any
 * well-formed string is acceptable — the cap only stops absurd input.
 */
export function opaqueTokenParamSchema(paramName) {
  return {
    params: z.object({
      [paramName]: z.string().trim().min(1, 'Token is required').max(500, 'Token is too long'),
    }),
  };
}

/** A single UUID path param, e.g. { personId }. */
export function uuidParamSchema(paramName) {
  return {
    params: z.object({
      [paramName]: z.string().uuid(`Invalid ${paramName} format`),
    }),
  };
}
