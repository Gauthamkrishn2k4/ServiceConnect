import type { RequestStatus } from '../types';

/** Statuses a PROVIDER may move a request to, per current status. Terminal states have no exits. */
export const PROVIDER_TRANSITIONS: Readonly<Record<RequestStatus, readonly RequestStatus[]>> = {
  PENDING: ['ACCEPTED', 'REJECTED'],
  ACCEPTED: ['IN_PROGRESS'],
  IN_PROGRESS: ['COMPLETED'],
  REJECTED: [],
  COMPLETED: [],
  CANCELLED: [],
};

/** Statuses from which a CUSTOMER may attempt cancellation (ACCEPTED is also time-limited). */
export const CUSTOMER_CANCELLABLE: readonly RequestStatus[] = ['PENDING', 'ACCEPTED'];

/** Statuses that occupy the provider's time slot. */
export const ACTIVE_BOOKING_STATUSES: readonly RequestStatus[] = ['PENDING', 'ACCEPTED', 'IN_PROGRESS'];

/** Statuses after which counterpart contact details (phone) are shared. */
export const CONTACT_VISIBLE_STATUSES: readonly RequestStatus[] = ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'];

export function canProviderTransition(from: RequestStatus, to: RequestStatus): boolean {
  return PROVIDER_TRANSITIONS[from].includes(to);
}

export function isActiveBookingStatus(status: RequestStatus): boolean {
  return ACTIVE_BOOKING_STATUSES.includes(status);
}
