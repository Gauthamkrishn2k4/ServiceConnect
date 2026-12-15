/* Union types mirror the backend exactly. */
export type Role = 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED';
export type RateUnit = 'FIXED' | 'PER_HOUR' | 'INSPECTION_REQUIRED';
export type RequestStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export const REQUEST_STATUSES: readonly RequestStatus[] = [
  'PENDING',
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
];
export const RATE_UNITS: readonly RateUnit[] = ['FIXED', 'PER_HOUR', 'INSPECTION_REQUIRED'];

export interface Address {
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  address?: Address;
  accountStatus: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProviderSummary {
  displayName: string;
  approvalStatus: ApprovalStatus;
}

export interface SessionData {
  user: User;
  provider: ProviderSummary | null;
}

export interface WeeklyAvailability {
  dayOfWeek: number;
  slots: string[];
}
export interface BlockedDate {
  date: string;
  slots: string[];
}
export interface Availability {
  weekly: WeeklyAvailability[];
  blockedDates: BlockedDate[];
}

export interface ProviderProfile {
  id: string;
  userId: string;
  displayName: string;
  bio: string;
  experienceYears: number;
  serviceAreas: string[];
  profileImageUrl?: string;
  approvalStatus: ApprovalStatus;
  availability: Availability;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceCategory {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceListing {
  id: string;
  providerId: string;
  categoryId: string;
  title: string;
  description: string;
  baseRate: number;
  rateUnit: RateUnit;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Provider card in public search results. */
export interface ProviderCardData {
  id: string;
  displayName: string;
  bio: string;
  experienceYears: number;
  serviceAreas: string[];
  profileImageUrl?: string;
  services: Pick<ServiceListing, 'id' | 'title' | 'categoryId' | 'baseRate' | 'rateUnit'>[];
}

export interface PublicService {
  id: string;
  title: string;
  description: string;
  baseRate: number;
  rateUnit: RateUnit;
  category: { id: string; name: string };
}

export interface PublicProvider {
  id: string;
  displayName: string;
  bio: string;
  experienceYears: number;
  serviceAreas: string[];
  profileImageUrl: string | null;
  workingDays: number[];
  services: PublicService[];
}

export type UnavailableReason = 'BLOCKED' | 'BOOKED' | 'PAST';
export interface SlotState {
  slot: string;
  available: boolean;
  reason?: UnavailableReason;
}
export interface DaySlots {
  date: string;
  isWorkingDay: boolean;
  slots: SlotState[];
}

export interface StatusHistoryItem {
  status: RequestStatus;
  changedByRole: Role;
  at: string;
  note?: string;
}

export interface ServiceRequest {
  id: string;
  requestReference: string;
  status: RequestStatus;
  requestedDate: string;
  requestedTimeSlot: string;
  serviceAddress: string;
  problemDescription: string;
  customer: { id: string; name: string; phone?: string };
  provider: { id: string; name: string; phone?: string };
  service: { id: string; title: string; categoryName: string; baseRate: number; rateUnit: RateUnit };
  statusHistory: StatusHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CustomerDashboardData {
  counts: {
    pending: number;
    accepted: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    rejected: number;
    total: number;
  };
  recent: ServiceRequest[];
}

export interface ProviderDashboardData {
  counts: { pending: number; todayAccepted: number; inProgress: number; completed: number };
  pending: ServiceRequest[];
  todayAppointments: ServiceRequest[];
  inProgress: ServiceRequest[];
}

export interface AdminDashboardData {
  totals: { customers: number; providers: number; activeListings: number; requests: number };
  requestsByStatus: Record<RequestStatus, number>;
  providersByApproval: Record<ApprovalStatus, number>;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  accountStatus: AccountStatus;
  createdAt: string;
  providerApprovalStatus: ApprovalStatus | null;
}

/* ----- API envelope (generic, reused for every endpoint) ----- */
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
