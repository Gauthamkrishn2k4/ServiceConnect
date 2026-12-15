import { notFound } from 'next/navigation';
import type {
  AdminDashboardData,
  AdminUserRow,
  Availability,
  CustomerDashboardData,
  PageMeta,
  Paginated,
  ProviderCardData,
  ProviderDashboardData,
  ProviderProfile,
  PublicProvider,
  ServiceCategory,
  ServiceListing,
  ServiceRequest,
} from '@/types';
import { ApiClientError, type Query } from './http';
import { serverList, serverRequest } from './server-api';

/** Server-side data layer used by Server Components (initial, read-only fetching). */

export async function getCategories(): Promise<ServiceCategory[]> {
  return (await serverRequest<ServiceCategory[]>('/categories')).data;
}

export const getProviders = (query: Query): Promise<Paginated<ProviderCardData>> =>
  serverList<ProviderCardData>('/providers', query);

export async function getProvider(id: string): Promise<PublicProvider | null> {
  try {
    return (await serverRequest<PublicProvider>(`/providers/${id}`)).data;
  } catch (error) {
    if (error instanceof ApiClientError && (error.status === 404 || error.status === 422)) return null;
    throw error;
  }
}

export async function getRequest(id: string): Promise<ServiceRequest> {
  try {
    return (await serverRequest<ServiceRequest>(`/requests/${id}`)).data;
  } catch (error) {
    if (error instanceof ApiClientError && (error.status === 404 || error.status === 422)) notFound();
    throw error;
  }
}

export const getCustomerDashboard = async () =>
  (await serverRequest<CustomerDashboardData>('/requests/dashboard')).data;
export const getMyRequests = (query: Query) => serverList<ServiceRequest>('/requests/my', query);

export const getProviderDashboard = async () =>
  (await serverRequest<ProviderDashboardData>('/provider/dashboard')).data;
export const getProviderRequests = (query: Query) => serverList<ServiceRequest>('/provider/requests', query);
export const getProviderProfile = async () => (await serverRequest<ProviderProfile>('/provider/profile')).data;
export const getProviderListings = (query: Query) => serverList<ServiceListing>('/provider/services', query);
export const getProviderAvailability = async () => (await serverRequest<Availability>('/provider/availability')).data;

export const getAdminDashboard = async () => (await serverRequest<AdminDashboardData>('/admin/dashboard')).data;
export const getAdminUsers = (query: Query) => serverList<AdminUserRow>('/admin/users', query);
export const getAdminCategories = async () => (await serverRequest<ServiceCategory[]>('/admin/categories')).data;
export const getAdminRequests = (query: Query) => serverList<ServiceRequest>('/admin/requests', query);

export type { PageMeta };
