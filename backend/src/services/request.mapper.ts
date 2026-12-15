import type { Types } from 'mongoose';
import type {
  RateUnit,
  RequestStatus,
  Role,
  StatusHistoryEntry,
} from '../types';
import { CONTACT_VISIBLE_STATUSES } from '../utils/statusTransitions';

interface PopulatedUser {
  _id: Types.ObjectId;
  name?: string;
  phone?: string;
}

/** Structural shape of a ServiceRequest whose customer/provider were populated. */
export interface RequestSource {
  _id: Types.ObjectId;
  requestReference: string;
  customerId: PopulatedUser | null;
  providerId: PopulatedUser | null;
  serviceListingId: Types.ObjectId;
  serviceSnapshot: {
    title: string;
    categoryName: string;
    baseRate: number;
    rateUnit: RateUnit;
    providerName: string;
  };
  requestedDate: Date;
  requestedTimeSlot: string;
  serviceAddress: string;
  problemDescription: string;
  status: RequestStatus;
  statusHistory: StatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export interface RequestDto {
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
  statusHistory: { status: RequestStatus; changedByRole: Role; at: string; note?: string }[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Converts a populated request into the public API shape for a specific viewer.
 * Phone numbers are private: the counterpart only sees them once the job has been accepted.
 */
export function toRequestDto(doc: RequestSource, viewer: Role): RequestDto {
  const contactVisible = viewer === 'ADMIN' || CONTACT_VISIBLE_STATUSES.includes(doc.status);
  const customerPhone = viewer === 'CUSTOMER' || contactVisible ? doc.customerId?.phone : undefined;
  const providerPhone = viewer === 'PROVIDER' || contactVisible ? doc.providerId?.phone : undefined;

  return {
    id: String(doc._id),
    requestReference: doc.requestReference,
    status: doc.status,
    requestedDate: doc.requestedDate.toISOString().slice(0, 10),
    requestedTimeSlot: doc.requestedTimeSlot,
    serviceAddress: doc.serviceAddress,
    problemDescription: doc.problemDescription,
    customer: {
      id: doc.customerId ? String(doc.customerId._id) : '',
      name: doc.customerId?.name ?? 'Unknown customer',
      phone: customerPhone,
    },
    provider: {
      id: doc.providerId ? String(doc.providerId._id) : '',
      name: doc.serviceSnapshot.providerName,
      phone: providerPhone,
    },
    service: {
      id: String(doc.serviceListingId),
      title: doc.serviceSnapshot.title,
      categoryName: doc.serviceSnapshot.categoryName,
      baseRate: doc.serviceSnapshot.baseRate,
      rateUnit: doc.serviceSnapshot.rateUnit,
    },
    statusHistory: doc.statusHistory.map((h) => ({
      status: h.status,
      changedByRole: h.changedByRole,
      at: h.at.toISOString(),
      note: h.note,
    })),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
