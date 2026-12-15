import { Schema, model } from 'mongoose';
import {
  RATE_UNITS,
  REQUEST_STATUSES,
  ROLES,
  type IServiceRequest,
  type ServiceSnapshot,
  type StatusHistoryEntry,
} from '../types';
import { baseSchemaOptions } from './schemaOptions';

const statusHistorySchema = new Schema<StatusHistoryEntry>(
  {
    status: { type: String, enum: REQUEST_STATUSES, required: true },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    changedByRole: { type: String, enum: ROLES, required: true },
    at: { type: Date, required: true, default: Date.now },
    note: { type: String, trim: true, maxlength: 300 },
  },
  { _id: false },
);

const snapshotSchema = new Schema<ServiceSnapshot>(
  {
    title: { type: String, required: true },
    categoryName: { type: String, required: true },
    baseRate: { type: Number, required: true, min: 0 },
    rateUnit: { type: String, enum: RATE_UNITS, required: true },
    providerName: { type: String, required: true },
  },
  { _id: false },
);

const serviceRequestSchema = new Schema<IServiceRequest>(
  {
    requestReference: { type: String, required: true, unique: true, uppercase: true, trim: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    providerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    serviceListingId: { type: Schema.Types.ObjectId, ref: 'ServiceListing', required: true },
    serviceSnapshot: { type: snapshotSchema, required: true },
    requestedDate: { type: Date, required: true },
    requestedTimeSlot: { type: String, required: true, match: /^\d{2}:\d{2}-\d{2}:\d{2}$/ },
    serviceAddress: { type: String, required: true, trim: true, minlength: 5, maxlength: 300 },
    problemDescription: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    status: { type: String, enum: REQUEST_STATUSES, required: true, default: 'PENDING' },
    slotLocked: { type: Boolean, required: true, default: true },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  {
    ...baseSchemaOptions,
    toJSON: {
      ...baseSchemaOptions.toJSON,
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret._id;
        if (ret.requestedDate instanceof Date) {
          ret.requestedDate = ret.requestedDate.toISOString().slice(0, 10);
        }
        return ret;
      },
    },
  },
);

serviceRequestSchema.index({ customerId: 1, createdAt: -1 });
serviceRequestSchema.index({ providerId: 1, status: 1, requestedDate: 1 });
serviceRequestSchema.index({ providerId: 1, requestedDate: 1 });
serviceRequestSchema.index({ status: 1, createdAt: -1 });
serviceRequestSchema.index({ requestedDate: 1 });

/**
 * Double-booking guard enforced by MongoDB itself (not just by application checks):
 * at most one slot-locking request per provider + date + exact slot. Races between two
 * customers booking the same slot produce an E11000 error which the service maps to 409.
 */
serviceRequestSchema.index(
  { providerId: 1, requestedDate: 1, requestedTimeSlot: 1 },
  { unique: true, partialFilterExpression: { slotLocked: true }, name: 'unique_locked_slot' },
);

export const ServiceRequest = model<IServiceRequest>('ServiceRequest', serviceRequestSchema);
