import { Schema, model } from 'mongoose';
import type { IServiceCategory } from '../types';
import { baseSchemaOptions } from './schemaOptions';

const serviceCategorySchema = new Schema<IServiceCategory>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    isActive: { type: Boolean, default: true },
  },
  baseSchemaOptions,
);

// Case-insensitive uniqueness: "Plumbing" and "plumbing" are the same category.
serviceCategorySchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
serviceCategorySchema.index({ isActive: 1 });

export const ServiceCategory = model<IServiceCategory>('ServiceCategory', serviceCategorySchema);
