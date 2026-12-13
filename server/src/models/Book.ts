import { model, Schema, type InferSchemaType, type Types } from 'mongoose';
import { CATEGORIES, FIELD_LIMITS } from '../constants/index.js';

const bookSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: FIELD_LIMITS.TITLE_MAX },
    author: { type: String, required: true, trim: true, maxlength: FIELD_LIMITS.AUTHOR_MAX },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: FIELD_LIMITS.DESCRIPTION_MAX,
    },
    category: { type: String, enum: CATEGORIES, required: true },
    // Fee for renting one copy, in cents.
    rentalFeeCents: { type: Number, required: true, min: 1, validate: Number.isInteger },
    // GridFS file id of the cover image.
    coverImageId: { type: Schema.Types.ObjectId, required: true },
  },
  { timestamps: true },
);

bookSchema.index({ title: 1, _id: 1 });
bookSchema.index({ category: 1, title: 1 });

export type BookRecord = InferSchemaType<typeof bookSchema> & { _id: Types.ObjectId };

export const Book = model('Book', bookSchema);
