import { z } from 'zod';
import { amountSchema } from './common.js';

/**
 * Validation for /api/admin routes. Previously NONE of these routes used
 * the `validate` middleware: bodies reached the controllers unchecked, so
 * wrong data either coerced silently or crashed the query with a 500.
 *
 * Every rule below mirrors what the controller already expects (or the
 * frontend already sends) — the sensitive-action password + reason checks
 * in verifyAdminSensitiveAction stay as the second line of defence.
 *
 * Real holes this closes:
 * - toggleUserStatus: `isActive: Boolean(isActive)` meant a missing
 *   isActive DEACTIVATED the user and the string "false" ACTIVATED them.
 *   isActive is now a required boolean.
 * - overrideExpense/overridePayment: `parseInt(totalAmount)` / `status` /
 *   `mode` went straight to the query, so NaN, negative, zero, or a bogus
 *   enum value died as a 500 (DB check / PG enum violation) instead of a 400.
 * - updateUserDisplayName: an unbounded name hit the varchar(255) column
 *   and 500'd past 255 chars.
 * - :userId/:groupId/:id params were never UUID-checked, so a garbage id
 *   died as a 500 ("invalid input syntax for type uuid") in the lookup.
 */

const uuid = (label) => z.string().uuid(`Invalid ${label} format`);
const userIdParams = { params: z.object({ userId: uuid('userId') }) };
const groupIdParams = { params: z.object({ groupId: uuid('groupId') }) };
const entityIdParams = { params: z.object({ id: uuid('id') }) };

/**
 * Reason / password confirmation fields are deliberately NOT validated
 * here: verifyAdminSensitiveAction owns them and returns specific error
 * codes the API contract relies on (REASON_REQUIRED for a missing/short
 * reason, PASSWORD_REQUIRED, INVALID_ADMIN_PASSWORD, and the wrong-
 * password rate limit). Validating them in Zod first would mask those
 * codes behind a generic VALIDATION_ERROR. They are declared as unknown
 * so the validate middleware passes them through untouched instead of
 * stripping them (Zod strips undeclared keys).
 */
const reasonPassthrough = z.unknown();
const currentPasswordPassthrough = z.unknown();
const passwordPassthrough = z.unknown();

const sensitiveBody = (extra) =>
  z.object({ reason: reasonPassthrough, currentPassword: currentPasswordPassthrough, ...extra });

export const toggleUserStatusSchema = {
  ...userIdParams,
  body: sensitiveBody({ isActive: z.boolean({ required_error: 'isActive is required' }) }),
};

export const changeUserRoleSchema = {
  ...userIdParams,
  body: sensitiveBody({ role: z.enum(['admin', 'user']) }),
};

export const forceSignOutUserSchema = {
  ...userIdParams,
  body: sensitiveBody({}),
};

export const impersonateUserSchema = {
  ...userIdParams,
  // Reason is optional here: the controller defaults it to
  // 'Admin account impersonation' when absent, and
  // verifyAdminSensitiveAction owns the length check.
  body: z.object({
    reason: reasonPassthrough,
    currentPassword: currentPasswordPassthrough,
  }),
};

export const updateUserDisplayNameSchema = {
  ...userIdParams,
  body: z.object({
    name: z.string().trim().min(1, 'A valid display name is required').max(60),
  }),
};

export const generateResetCredentialSchema = {
  ...entityIdParams,
  body: z.object({
    reason: reasonPassthrough,
    currentPassword: currentPasswordPassthrough,
    expiresInHours: z.number().int().min(1).max(24).optional().default(1),
    requestId: uuid('requestId').optional(),
  }),
};

export const transferGroupHostSchema = {
  ...groupIdParams,
  body: sensitiveBody({ newHostUserId: uuid('newHostUserId') }),
};

export const freezeGroupSchema = {
  ...groupIdParams,
  body: sensitiveBody({}),
};

export const unfreezeGroupSchema = {
  ...groupIdParams,
  body: sensitiveBody({}),
};

export const reopenGroupAdminSchema = {
  ...groupIdParams,
  body: sensitiveBody({}),
};

export const restoreGroupAdminSchema = {
  ...groupIdParams,
  body: sensitiveBody({}),
};

export const overrideExpenseSchema = {
  ...entityIdParams,
  body: z.object({
    action: z.enum(['edit', 'void', 'restore']),
    title: z.string().trim().min(1, 'Title cannot be empty').max(200).optional(),
    totalAmount: amountSchema('Total amount must be a positive integer in paise').optional(),
    reason: reasonPassthrough,
    password: passwordPassthrough,
  }),
};

export const overridePaymentSchema = {
  ...entityIdParams,
  body: z.object({
    action: z.enum(['edit', 'void', 'restore']),
    amount: amountSchema('Payment amount must be a positive integer in paise').optional(),
    status: z.enum(['pending', 'accepted', 'rejected']).optional(),
    mode: z.enum(['cash', 'online']).optional(),
    reason: reasonPassthrough,
    password: passwordPassthrough,
  }),
};

export const exportEntitySchema = {
  params: z.object({
    entity: z.enum(['users', 'groups', 'payments', 'expenses', 'audit']),
  }),
  body: z.object({
    password: passwordPassthrough,
    reason: reasonPassthrough,
  }),
};

export const dismissResetRequestSchema = {
  ...entityIdParams,
  body: z.object({
    reason: z.string().trim().max(500, 'Reason must not exceed 500 characters').optional(),
  }),
};

export const updateAdminSettingsSchema = {
  body: z.object({
    // The settings object itself is validated inline with the strict
    // settingsUpdateSchema (whitelisted keys only); this schema only
    // gates the confirmation fields up front.
    settings: z.unknown(),
    reason: reasonPassthrough,
    currentPassword: currentPasswordPassthrough,
  }),
};

export const getUserDetailSchema = userIdParams;
export const getAdminGroupLedgerSchema = groupIdParams;
export const revokeShareLinkAdminSchema = {
  params: z.object({ personId: uuid('personId') }),
};
export const revokeGroupShareLinksSchema = groupIdParams;
