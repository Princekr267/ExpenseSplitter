import { z } from 'zod';
import {
  MAX_AMOUNT_PAISE,
  amountSchema,
  optionalDateStringSchema,
  expenseCategorySchema,
  expenseStatusSchema,
} from './common.js';

/**
 * Split math itself (exact sums must equal the total, percentages must sum
 * to 100%, no duplicates, no negative shares) is enforced by splitService,
 * which throws a 400 SplitValidationError. These schemas add the checks the
 * service cannot see: field types, per-split-type field requirements,
 * array sizes, and the category/status vocabularies.
 */

const splitItemSchema = z
  .object({
    personId: z.string().uuid('Invalid person ID format'),
    amount: z.number().int().nonnegative().max(MAX_AMOUNT_PAISE).optional(),
    exactAmount: z.number().int().nonnegative().max(MAX_AMOUNT_PAISE).optional(),
    basisPoints: z.number().int().min(0).max(10000).optional(),
  })
  .refine((s) => s.amount === undefined || s.exactAmount === undefined || s.amount === s.exactAmount, {
    message: 'Split amount and exactAmount must match when both are provided',
    path: ['amount'],
  });

const personIdArraySchema = z.array(z.string().uuid('Invalid person ID format')).max(200, 'Too many people in split');
const splitsArraySchema = z.array(splitItemSchema).max(200, 'Too many splits');

/**
 * Cross-field split rules, applied only for the split types whose inputs
 * are actually present in the request. On update, splitType/splits may be
 * absent (the controller reuses the stored splits), so the refine only
 * fires when the relevant fields are supplied together.
 */
function splitDetailsRefine(data, ctx) {
  const splitType = data.splitType;
  const splits = data.splits;
  if (!splitType || !splits || splits.length === 0) return;

  if (splitType === 'exact') {
    splits.forEach((s, i) => {
      if (s.amount === undefined && s.exactAmount === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Each exact split needs an amount (in paise)',
          path: ['splits', i, 'amount'],
        });
      }
    });
  }

  if (splitType === 'percentage') {
    splits.forEach((s, i) => {
      if (s.basisPoints === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Each percentage split needs basisPoints (10000 = 100%)',
          path: ['splits', i, 'basisPoints'],
        });
      }
    });
  }
}

export const createExpenseSchema = {
  params: z.object({
    groupId: z.string().uuid('Invalid group ID format'),
  }),
  body: z
    .object({
      title: z.string().trim().min(1, 'Title is required').max(200),
      totalAmount: amountSchema('Total amount must be a positive integer in paise'),
      date: optionalDateStringSchema,
      paidByPersonId: z.string().uuid('Invalid paidByPersonId format'),
      category: expenseCategorySchema.optional(),
      paymentStatus: expenseStatusSchema.optional(),
      status: expenseStatusSchema.optional(),
      description: z.string().trim().max(1000).optional().default(''),
      splitType: z.enum(['equal', 'exact', 'percentage']).default('equal'),
      splits: splitsArraySchema.optional().default([]),
      selectedPersonIds: personIdArraySchema.optional().default([]),
    })
    .superRefine((data, ctx) => {
      // splitType always has a value here (default 'equal').
      if (data.splitType === 'exact' && data.splits.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'At least one split is required for an exact split',
          path: ['splits'],
        });
      }
      if (data.splitType === 'percentage' && data.splits.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'At least one split is required for a percentage split',
          path: ['splits'],
        });
      }
      splitDetailsRefine(data, ctx);
    }),
};

export const updateExpenseSchema = {
  params: z.object({
    groupId: z.string().uuid('Invalid group ID format'),
    expenseId: z.string().uuid('Invalid expense ID format'),
  }),
  body: z
    .object({
      title: z.string().trim().min(1, 'Title cannot be empty').max(200).optional(),
      totalAmount: amountSchema('Total amount must be a positive integer in paise').optional(),
      date: optionalDateStringSchema,
      paidByPersonId: z.string().uuid('Invalid paidByPersonId format').optional(),
      category: expenseCategorySchema.optional(),
      paymentStatus: expenseStatusSchema.optional(),
      status: expenseStatusSchema.optional(),
      description: z.string().trim().max(1000).optional(),
      splitType: z.enum(['equal', 'exact', 'percentage']).optional(),
      splits: splitsArraySchema.optional(),
      selectedPersonIds: personIdArraySchema.optional(),
    })
    .superRefine(splitDetailsRefine),
};

export const expenseParamsSchema = {
  params: z.object({
    groupId: z.string().uuid('Invalid group ID format'),
    expenseId: z.string().uuid('Invalid expense ID format'),
  }),
};

export const clearExpenseSplitSchema = {
  params: z.object({
    groupId: z.string().uuid('Invalid group ID format'),
    expenseId: z.string().uuid('Invalid expense ID format'),
  }),
  body: z.object({
    personId: z.string().uuid('Invalid person ID format'),
    reason: z.string().trim().min(1, 'A reason is required').max(255),
  }),
};

export const unclearExpenseSplitSchema = {
  params: z.object({
    groupId: z.string().uuid('Invalid group ID format'),
    expenseId: z.string().uuid('Invalid expense ID format'),
  }),
  body: z.object({
    personId: z.string().uuid('Invalid person ID format'),
  }),
};
