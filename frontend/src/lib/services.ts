import type {
  Availability,
  DaySlots,
  ProviderProfile,
  ProviderSummary,
  ServiceCategory,
  ServiceListing,
  ServiceRequest,
  User,
  Address,
  ApprovalStatus,
  AccountStatus,
  RateUnit,
  RequestStatus,
} from '@/types';
import { apiRequest } from './api-client';

/**
 * Service layer: every browser -> API call lives here, so components never build URLs or
 * parse envelopes themselves.
 */

/* ------------------------------ auth ------------------------------ */
export const authService = {
  login: (body: { email: string; password: string }) =>
    apiRequest<{ user: User }>('/auth/login', { method: 'POST', body }).then((r) => r.data.user),
  register: (body: { name: string; email: string; password: string; role: 'CUSTOMER' | 'PROVIDER'; phone?: string }) =>
    apiRequest<{ user: User }>('/auth/register', { method: 'POST', body }).then((r) => r.data.user),
  logout: () => apiRequest<null>('/auth/logout', { method: 'POST' }),
  updateAccount: (body: { name: string; phone: string; address: Address }) =>
    apiRequest<{ user: User }>('/auth/me', { method: 'PATCH', body }).then((r) => r.data.user),
};

/* ----------------------------- discovery ---------------------------- */
export const discoveryService = {
  daySlots: (providerId: string, date: string) =>
    apiRequest<DaySlots>(`/providers/${providerId}/availability`, { query: { date } }).then((r) => r.data),
};

/* ----------------------------- requests ----------------------------- */
export interface CreateRequestPayload {
  providerId: string;
  serviceListingId: string;
  requestedDate: string;
  requestedTimeSlot: string;
  serviceAddress: string;
  problemDescription: string;
}

export const requestService = {
  create: (body: CreateRequestPayload) =>
    apiRequest<ServiceRequest>('/requests', { method: 'POST', body }).then((r) => r.data),
  cancel: (id: string, reason?: string) =>
    apiRequest<ServiceRequest>(`/requests/${id}/cancel`, { method: 'PATCH', body: reason ? { reason } : {} }).then((r) => r.data),
  updateStatus: (id: string, status: Exclude<RequestStatus, 'PENDING' | 'CANCELLED'>, note?: string) =>
    apiRequest<ServiceRequest>(`/provider/requests/${id}/status`, {
      method: 'PATCH',
      body: note ? { status, note } : { status },
    }).then((r) => r.data),
};

/* ----------------------------- provider ----------------------------- */
export interface ListingPayload {
  categoryId: string;
  title: string;
  description: string;
  baseRate: number;
  rateUnit: RateUnit;
  isActive: boolean;
}

export const providerService = {
  saveProfile: (body: {
    displayName: string;
    bio: string;
    experienceYears: number;
    serviceAreas: string[];
    profileImageUrl: string;
  }) => apiRequest<ProviderProfile>('/provider/profile', { method: 'PUT', body }).then((r) => r.data),
  createListing: (body: ListingPayload) =>
    apiRequest<ServiceListing>('/provider/services', { method: 'POST', body }).then((r) => r.data),
  updateListing: (id: string, body: ListingPayload) =>
    apiRequest<ServiceListing>(`/provider/services/${id}`, { method: 'PUT', body }).then((r) => r.data),
  deactivateListing: (id: string) =>
    apiRequest<ServiceListing>(`/provider/services/${id}`, { method: 'DELETE' }).then((r) => r.data),
  saveAvailability: (body: Availability) =>
    apiRequest<Availability>('/provider/availability', { method: 'PUT', body }).then((r) => r.data),
};

/* ------------------------------- admin ------------------------------ */
export const adminService = {
  setUserStatus: (id: string, accountStatus: AccountStatus) =>
    apiRequest<User>(`/admin/users/${id}/status`, { method: 'PATCH', body: { accountStatus } }).then((r) => r.data),
  setProviderApproval: (id: string, approvalStatus: Exclude<ApprovalStatus, 'PENDING'>) =>
    apiRequest<ProviderProfile>(`/admin/providers/${id}/status`, { method: 'PATCH', body: { approvalStatus } }).then(
      (r) => r.data,
    ),
  createCategory: (body: { name: string; description: string }) =>
    apiRequest<ServiceCategory>('/admin/categories', { method: 'POST', body }).then((r) => r.data),
  updateCategory: (id: string, body: { name: string; description: string }) =>
    apiRequest<ServiceCategory>(`/admin/categories/${id}`, { method: 'PUT', body }).then((r) => r.data),
  setCategoryStatus: (id: string, isActive: boolean) =>
    apiRequest<ServiceCategory>(`/admin/categories/${id}/status`, { method: 'PATCH', body: { isActive } }).then(
      (r) => r.data,
    ),
};

export type { ProviderSummary };
