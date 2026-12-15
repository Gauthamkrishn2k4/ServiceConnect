import type { SchemaOptions } from 'mongoose';

/**
 * Shared options: timestamps + a toJSON transform that exposes `id` instead of `_id`
 * and can never leak `passwordHash`, even if a query forgets to exclude it.
 */
export const baseSchemaOptions: SchemaOptions = {
  timestamps: true,
  versionKey: false,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      delete ret._id;
      delete ret.passwordHash;
      return ret;
    },
  },
};
