import { asyncHandler, currentUser } from '../utils/asyncHandler';
import { pageMeta, sendSuccess } from '../utils/response';
import * as adminService from '../services/admin.service';
import * as requestService from '../services/request.service';
import type {
  AdminUserListQuery,
  ProviderApprovalInput,
  UserAccountStatusInput,
} from '../validators/admin.validators';
import type { AdminRequestListQuery } from '../validators/request.validators';

export const dashboard = asyncHandler(async (_req, res) => {
  sendSuccess(res, await adminService.getDashboardStats());
});

export const listUsers = asyncHandler(async (req, res) => {
  const query = req.query as unknown as AdminUserListQuery;
  const { items, total } = await adminService.listUsers(query);
  sendSuccess(res, items, { meta: pageMeta(query.page, query.limit, total) });
});

export const setProviderApproval = asyncHandler(async (req, res) => {
  const profile = await adminService.setProviderApproval(req.params.id as string, req.body as ProviderApprovalInput);
  sendSuccess(res, profile, {
    message: profile.approvalStatus === 'APPROVED' ? 'Provider approved' : 'Provider suspended',
  });
});

export const setUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.setUserAccountStatus(
    currentUser(req).id,
    req.params.id as string,
    req.body as UserAccountStatusInput,
  );
  sendSuccess(res, user, {
    message: user.accountStatus === 'ACTIVE' ? 'Account reactivated' : 'Account suspended',
  });
});

export const listRequests = asyncHandler(async (req, res) => {
  const query = req.query as unknown as AdminRequestListQuery;
  const { items, total } = await requestService.listAllRequests(query);
  sendSuccess(res, items, { meta: pageMeta(query.page, query.limit, total) });
});
