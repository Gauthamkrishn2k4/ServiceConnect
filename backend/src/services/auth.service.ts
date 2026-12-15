import bcrypt from 'bcryptjs';
import { ProviderProfile, User } from '../models';
import type { ApprovalStatus } from '../types';
import { ApiError } from '../utils/ApiError';
import { signToken } from '../utils/token';
import type { LoginInput, RegisterInput, UpdateMeInput } from '../validators/auth.validators';

const BCRYPT_ROUNDS = 12;
// A real bcrypt hash used to burn the same CPU time when the email does not exist,
// so response timing does not reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync('timing-attack-protection', BCRYPT_ROUNDS);

export async function registerUser(input: RegisterInput) {
  const existing = await User.exists({ email: input.email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists', 'EMAIL_TAKEN', [
      { path: 'email', message: 'Email is already registered' },
    ]);
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  // The unique index on email is the real guard against concurrent duplicate registrations;
  // the error handler turns its E11000 into the same 409 response.
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: input.role,
    phone: input.phone,
  });

  if (user.role === 'PROVIDER') {
    await ProviderProfile.create({
      userId: user._id,
      displayName: user.name,
      approvalStatus: 'PENDING',
    });
  }

  return { user, token: signToken(user.id as string, user.role) };
}

export async function loginUser(input: LoginInput) {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  const hash = user?.passwordHash ?? DUMMY_HASH;
  const matches = await bcrypt.compare(input.password, hash);

  if (!user || !matches) throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  if (user.accountStatus !== 'ACTIVE') {
    throw ApiError.forbidden('Your account has been suspended. Please contact support.', 'ACCOUNT_SUSPENDED');
  }

  return { user, token: signToken(user.id as string, user.role) };
}

export interface ProviderSummary {
  displayName: string;
  approvalStatus: ApprovalStatus;
}

export async function getSession(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.unauthorized('Your session is invalid or has expired', 'INVALID_TOKEN');

  let provider: ProviderSummary | null = null;
  if (user.role === 'PROVIDER') {
    const profile = await ProviderProfile.findOne({ userId: user._id }).select('displayName approvalStatus');
    if (profile) provider = { displayName: profile.displayName, approvalStatus: profile.approvalStatus };
  }
  return { user, provider };
}

export async function updateMe(userId: string, input: UpdateMeInput) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  if (input.name !== undefined) user.name = input.name;
  if (input.phone !== undefined) user.phone = input.phone || undefined;
  if (input.address !== undefined) user.address = { ...user.address, ...input.address };
  await user.save();
  return user;
}
