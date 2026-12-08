import { z } from 'zod';
import { optionalDateStringSchema } from './common.js';

export const createGroupSchema = {
  body: z.object({
    name: z.string().trim().min(1, 'Group name is required').max(100),
    // Any real date: ISO datetime (what the app sends) or YYYY-MM-DD.
    // Previously this was `.datetime().optional().or(z.string().optional())`,
    // which accepted ANY string — an invalid date then crashed the insert
    // with a 500 instead of a 400.
    date: optionalDateStringSchema,
    description: z.string().trim().max(500).optional().default(''),
  }),
};

export const updateGroupSchema = {
  params: z.object({
    groupId: z.string().uuid('Invalid group ID format'),
  }),
  body: z.object({
    name: z.string().trim().min(1, 'Group name cannot be empty').max(100).optional(),
    date: optionalDateStringSchema,
    description: z.string().trim().max(500).optional(),
  }),
};

export const groupIdParamSchema = {
  params: z.object({
    groupId: z.string().uuid('Invalid group ID format'),
  }),
};
