import { z } from 'zod';
import {
  optionalEmailSchema,
  optionalPhoneSchema,
  passwordSchema,
} from './authValidation.js';

/**
 * Validation for /api/me routes. The controllers already checked these
 * fields inline (and still do, as defence in depth); these schemas move
 * the same rules into the `validate` middleware so bad input is rejected
 * with a 400 VALIDATION_ERROR in the standard format before the handler
 * runs. Every rule mirrors the inline check it duplicates.
 */

export const updateProfileSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60).optional(),
    // The profile form sends `null` to clear a field (email/phone/upiId),
    // so null is a legitimate value here, not invalid input.
    phone: optionalPhoneSchema.nullable(),
    email: optionalEmailSchema.nullable(),
    avatarColor: z
      .enum(['indigo', 'emerald', 'violet', 'amber', 'rose', 'cyan', 'blue', 'slate'])
      .optional(),
    upiId: z
      .string()
      .trim()
      .max(321, 'UPI ID is too long')
      .regex(/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/, 'Invalid UPI ID format (e.g. name@bank)')
      .optional()
      .or(z.literal(''))
      .nullable(),
    showUpi: z.boolean().optional(),
    defaultPaymentMode: z.enum(['online', 'cash']).optional(),
    defaultSplitType: z.enum(['equal', 'exact', 'percentage']).optional(),
  }),
};

export const changePasswordSchema = {
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
  }),
};
