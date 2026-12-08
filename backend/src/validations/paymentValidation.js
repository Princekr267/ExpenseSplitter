import { z } from 'zod';
import { amountSchema, optionalDateStringSchema } from './common.js';

/**
 * Payment validation. Membership/ownership (both parties must belong to
 * this group; friends may only send as themselves; a linked bill must
 * belong to this group and include the sender) is enforced by the
 * controllers, which have the database context — these schemas enforce
 * everything checkable from the payload alone, so bad data is rejected
 * with a 400 before any of those lookups run.
 */

const groupIdParams = z.object({
  groupId: z.string().uuid('Invalid group ID format'),
});

export const createHostPaymentSchema = {
  params: groupIdParams,
  body: z
    .object({
      fromPersonId: z.string().uuid('Invalid fromPersonId format'),
      toPersonId: z.string().uuid('Invalid toPersonId format'),
      // Optional link to the specific bill being paid. When present, the
      // payment settles that bill's row (see allocation in the frontend);
      // when absent, it is a person-level payment allocated FIFO.
      expenseId: z.string().uuid('Invalid expenseId format').optional(),
      amount: amountSchema('Payment amount must be a positive integer in paise'),
      date: optionalDateStringSchema,
      mode: z.enum(['cash', 'online']),
      description: z.string().trim().max(1000).optional().default(''),
      reference: z.string().trim().max(255).optional().default(''),
    })
    .refine((data) => data.fromPersonId !== data.toPersonId, {
      message: 'Sender and receiver must be different members',
      path: ['toPersonId'],
    }),
};

export const paymentParamsSchema = {
  params: z.object({
    groupId: z.string().uuid('Invalid group ID format'),
    paymentId: z.string().uuid('Invalid payment ID format'),
  }),
};

/** Host rejects a pending payment. The reason was previously unchecked at the route layer. */
export const rejectPaymentSchema = {
  params: z.object({
    groupId: z.string().uuid('Invalid group ID format'),
    paymentId: z.string().uuid('Invalid payment ID format'),
  }),
  body: z.object({
    reason: z.string().trim().min(1, 'A rejection reason is required so the friend knows why').max(1000),
  }),
};

export const createFriendPaymentSchema = {
  body: z.object({
    personId: z.string().uuid('Invalid personId').optional(),
    groupId: z.string().uuid('Invalid groupId'),
    amount: amountSchema('Payment amount must be a positive integer in paise'),
    date: optionalDateStringSchema,
    mode: z.enum(['cash', 'online']),
    description: z.string().trim().max(1000).optional().default(''),
    reference: z.string().trim().max(255).optional().default(''),
  }),
};

export const resubmitFriendPaymentSchema = {
  params: z.object({ paymentId: z.string().uuid() }),
  body: z.object({
    amount: amountSchema().optional(),
    date: optionalDateStringSchema,
    mode: z.enum(['cash', 'online']).optional(),
    description: z.string().trim().max(1000).optional(),
    reference: z.string().trim().max(255).optional(),
  }),
};
