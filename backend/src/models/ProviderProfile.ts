import { Schema, model } from 'mongoose';
import {
  APPROVAL_STATUSES,
  type Availability,
  type BlockedDate,
  type IProviderProfile,
  type WeeklyAvailability,
} from '../types';
import { baseSchemaOptions } from './schemaOptions';

const weeklySchema = new Schema<WeeklyAvailability>(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    slots: { type: [String], default: [] },
  },
  { _id: false },
);

const blockedDateSchema = new Schema<BlockedDate>(
  {
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    slots: { type: [String], default: [] },
  },
  { _id: false },
);

const availabilitySchema = new Schema<Availability>(
  {
    weekly: { type: [weeklySchema], default: [] },
    blockedDates: { type: [blockedDateSchema], default: [] },
  },
  { _id: false },
);

const providerProfileSchema = new Schema<IProviderProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    displayName: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    experienceYears: { type: Number, min: 0, max: 60, default: 0 },
    serviceAreas: { type: [String], default: [] },
    profileImageUrl: { type: String, trim: true, maxlength: 500 },
    approvalStatus: { type: String, enum: APPROVAL_STATUSES, required: true, default: 'PENDING' },
    availability: {
      type: availabilitySchema,
      default: () => ({ weekly: [], blockedDates: [] }),
    },
  },
  baseSchemaOptions,
);

providerProfileSchema.index({ approvalStatus: 1, displayName: 1 });
providerProfileSchema.index({ serviceAreas: 1 });

export const ProviderProfile = model<IProviderProfile>('ProviderProfile', providerProfileSchema);
