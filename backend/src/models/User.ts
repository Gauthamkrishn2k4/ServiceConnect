import { Schema, model } from 'mongoose';
import { ACCOUNT_STATUSES, ROLES, type Address, type IUser } from '../types';
import { baseSchemaOptions } from './schemaOptions';

const addressSchema = new Schema<Address>(
  {
    street: { type: String, trim: true, maxlength: 200 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    postalCode: { type: String, trim: true, maxlength: 20 },
  },
  { _id: false },
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, default: 'CUSTOMER' },
    phone: { type: String, trim: true, maxlength: 20 },
    address: { type: addressSchema },
    accountStatus: { type: String, enum: ACCOUNT_STATUSES, required: true, default: 'ACTIVE' },
  },
  baseSchemaOptions,
);

userSchema.index({ role: 1, accountStatus: 1, createdAt: -1 });

export const User = model<IUser>('User', userSchema);
