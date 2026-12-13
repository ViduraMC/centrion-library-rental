import { model, Schema, type InferSchemaType, type Types } from 'mongoose';
import { FIELD_LIMITS, ROLES } from '../constants/index.js';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: FIELD_LIMITS.NAME_MAX },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: FIELD_LIMITS.EMAIL_MAX,
    },
    // Left out of every query unless it is selected explicitly.
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.CUSTOMER,
      required: true,
    },
  },
  { timestamps: true },
);

export type UserRecord = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };

export const User = model('User', userSchema);
