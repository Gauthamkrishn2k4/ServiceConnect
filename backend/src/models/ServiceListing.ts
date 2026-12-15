import { Schema, model } from 'mongoose';
import { RATE_UNITS, type IServiceListing } from '../types';
import { baseSchemaOptions } from './schemaOptions';

const serviceListingSchema = new Schema<IServiceListing>(
  {
    // References the provider's User document (ProviderProfile is 1:1 with it via userId).
    providerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'ServiceCategory', required: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    baseRate: { type: Number, required: true, min: 0, default: 0 },
    rateUnit: { type: String, enum: RATE_UNITS, required: true },
    isActive: { type: Boolean, default: true },
  },
  baseSchemaOptions,
);

serviceListingSchema.index({ providerId: 1, isActive: 1 });
serviceListingSchema.index({ categoryId: 1, isActive: 1 });
serviceListingSchema.index({ isActive: 1 });

export const ServiceListing = model<IServiceListing>('ServiceListing', serviceListingSchema);
