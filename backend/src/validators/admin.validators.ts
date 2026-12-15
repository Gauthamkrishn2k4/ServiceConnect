import { z } from 'zod';
import { ACCOUNT_STATUSES, ROLES } from '../types';
import { emptyToUndefined, paginationShape } from './common';

export const adminUserListQuerySchema = z.object({
  ...paginationShape,
  role: emptyToUndefined(z.enum(ROLES)).optional(),
  accountStatus: emptyToUndefined(z.enum(ACCOUNT_STATUSES)).optional(),
  q: emptyToUndefined(z.string().trim().max(80)).optional(),
});
export type AdminUserListQuery = z.infer<typeof adminUserListQuerySchema>;

export const providerApprovalSchema = z
  .object({ approvalStatus: z.enum(['APPROVED', 'SUSPENDED']) })
  .strict();
export type ProviderApprovalInput = z.infer<typeof providerApprovalSchema>;

export const userAccountStatusSchema = z
  .object({ accountStatus: z.enum(ACCOUNT_STATUSES) })
  .strict();
export type UserAccountStatusInput = z.infer<typeof userAccountStatusSchema>;
