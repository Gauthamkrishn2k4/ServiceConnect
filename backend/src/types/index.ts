import type { Types } from 'mongoose';

/* ------------------------------------------------------------------ */
/* Union types (runtime arrays + derived types, reused by validators)  */
/* ------------------------------------------------------------------ */
export const ROLES = ['CUSTOMER', 'PROVIDER', 'ADMIN'] as const;
export const ACCOUNT_STATUSES = ['ACTIVE', 'SUSPENDED'] as const;
export const APPROVAL_STATUSES = ['PENDING', 'APPROVED', 'SUSPENDED'] as const;
export const RATE_UNITS = ['FIXED', 'PER_HOUR', 'INSPECTION_REQUIRED'] as const;
export const REQUEST_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
] as const;

export type Role = (typeof ROLES)[number];
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];
export type RateUnit = (typeof RATE_UNITS)[number];
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

/* ------------------------------------------------------------------ */
/* Domain interfaces                                                   */
/* ------------------------------------------------------------------ */
export interface Address {
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
}

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  phone?: string;
  address?: Address;
  accountStatus: AccountStatus;
  createdAt: Date;
  updatedAt: Date;
}

/** "HH:mm-HH:mm", e.g. "09:00-11:00" */
export type TimeSlot = string;

export interface WeeklyAvailability {
  /** 0 = Sunday ... 6 = Saturday */
  dayOfWeek: number;
  slots: TimeSlot[];
}

export interface BlockedDate {
  /** YYYY-MM-DD. An empty `slots` array blocks the entire day. */
  date: string;
  slots: TimeSlot[];
}

export interface Availability {
  weekly: WeeklyAvailability[];
  blockedDates: BlockedDate[];
}

export interface IProviderProfile {
  userId: Types.ObjectId;
  displayName: string;
  bio: string;
  experienceYears: number;
  serviceAreas: string[];
  profileImageUrl?: string;
  approvalStatus: ApprovalStatus;
  availability: Availability;
  createdAt: Date;
  updatedAt: Date;
}

export interface IServiceCategory {
  name: string;
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IServiceListing {
  providerId: Types.ObjectId;
  categoryId: Types.ObjectId;
  title: string;
  description: string;
  baseRate: number;
  rateUnit: RateUnit;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface StatusHistoryEntry {
  status: RequestStatus;
  changedBy: Types.ObjectId;
  changedByRole: Role;
  at: Date;
  note?: string;
}

export interface ServiceSnapshot {
  title: string;
  categoryName: string;
  baseRate: number;
  rateUnit: RateUnit;
  providerName: string;
}

export interface IServiceRequest {
  requestReference: string;
  customerId: Types.ObjectId;
  providerId: Types.ObjectId;
  serviceListingId: Types.ObjectId;
  /** Copy of listing data at booking time so later edits never rewrite history. */
  serviceSnapshot: ServiceSnapshot;
  requestedDate: Date;
  requestedTimeSlot: TimeSlot;
  serviceAddress: string;
  problemDescription: string;
  status: RequestStatus;
  /** true while the request occupies the provider's slot (PENDING/ACCEPTED/IN_PROGRESS). */
  slotLocked: boolean;
  statusHistory: StatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

/* ------------------------------------------------------------------ */
/* HTTP / API shapes                                                   */
/* ------------------------------------------------------------------ */
export interface AuthUser {
  id: string;
  role: Role;
  name: string;
  email: string;
}

export interface FieldError {
  path: string;
  message: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  message?: string;
  data: T;
  meta?: PageMeta;
}

export interface ApiFailure {
  success: false;
  message: string;
  code?: string;
  errors?: FieldError[];
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}
