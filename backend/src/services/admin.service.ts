import { ProviderProfile, ServiceListing, User } from '../models';
import type { ApprovalStatus, Role } from '../types';
import { ApiError } from '../utils/ApiError';
import { escapeRegex } from '../utils/misc';
import type {
  AdminUserListQuery,
  ProviderApprovalInput,
  UserAccountStatusInput,
} from '../validators/admin.validators';
import { countByStatus } from './request.service';

export async function getDashboardStats() {
  const [customers, providers, activeListings, requestCounts, providerApprovalRows] = await Promise.all([
    User.countDocuments({ role: 'CUSTOMER' }),
    User.countDocuments({ role: 'PROVIDER' }),
    ServiceListing.countDocuments({ isActive: true }),
    countByStatus({}),
    ProviderProfile.aggregate<{ _id: ApprovalStatus; count: number }>([
      { $group: { _id: '$approvalStatus', count: { $sum: 1 } } },
    ]),
  ]);

  const providersByApproval: Record<ApprovalStatus, number> = { PENDING: 0, APPROVED: 0, SUSPENDED: 0 };
  for (const row of providerApprovalRows) providersByApproval[row._id] = row.count;

  return {
    totals: {
      customers,
      providers,
      activeListings,
      requests: Object.values(requestCounts).reduce((a, b) => a + b, 0),
    },
    requestsByStatus: requestCounts,
    providersByApproval,
  };
}

export async function listUsers(query: AdminUserListQuery) {
  const filter: Record<string, unknown> = {};
  if (query.role) filter.role = query.role;
  if (query.accountStatus) filter.accountStatus = query.accountStatus;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    User.countDocuments(filter),
  ]);

  const providerIds = users.filter((u) => u.role === 'PROVIDER').map((u) => u._id);
  const profiles = providerIds.length
    ? await ProviderProfile.find({ userId: { $in: providerIds } }).select('userId approvalStatus displayName')
    : [];
  const profileByUser = new Map(profiles.map((p) => [String(p.userId), p]));

  const items = users.map((u) => {
    const profile = profileByUser.get(String(u._id));
    return {
      id: u.id as string,
      name: u.name,
      email: u.email,
      phone: u.phone ?? null,
      role: u.role as Role,
      accountStatus: u.accountStatus,
      createdAt: u.createdAt,
      providerApprovalStatus: profile?.approvalStatus ?? null,
    };
  });
  return { items, total };
}

export async function setProviderApproval(providerUserId: string, input: ProviderApprovalInput) {
  const user = await User.findOne({ _id: providerUserId, role: 'PROVIDER' }).select('_id');
  if (!user) throw ApiError.notFound('Provider not found');
  const profile = await ProviderProfile.findOne({ userId: providerUserId });
  if (!profile) throw ApiError.notFound('This provider has not created a profile yet', 'PROFILE_NOT_FOUND');
  profile.approvalStatus = input.approvalStatus;
  await profile.save();
  return profile;
}

export async function setUserAccountStatus(adminId: string, userId: string, input: UserAccountStatusInput) {
  if (adminId === userId) throw ApiError.badRequest('You cannot change the status of your own account', 'SELF_UPDATE');
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === 'ADMIN') throw ApiError.forbidden('Administrator accounts cannot be suspended here');
  user.accountStatus = input.accountStatus;
  await user.save();
  return user;
}
