import { model, Schema, type InferSchemaType, type Types } from 'mongoose';
import { COPY_STATUS, FORMATS } from '../constants/index.js';

/**
 * One physical copy on the shelf, or one licence for an e-book.
 * Stock is always counted from these records, so there is no separate counter to keep in sync.
 */
const bookCopySchema = new Schema(
  {
    barcode: { type: String, required: true, unique: true },
    book: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
    format: { type: String, enum: FORMATS, required: true },
    status: {
      type: String,
      enum: Object.values(COPY_STATUS),
      default: COPY_STATUS.AVAILABLE,
      required: true,
    },
    // Who has the copy and under which order. Both are null while it is on the shelf.
    borrower: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    order: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
  },
  { timestamps: true },
);

bookCopySchema.index({ book: 1, format: 1, status: 1 });
bookCopySchema.index({ status: 1, format: 1, book: 1 });
bookCopySchema.index({ order: 1 });

export type BookCopyRecord = InferSchemaType<typeof bookCopySchema> & { _id: Types.ObjectId };

export const BookCopy = model('BookCopy', bookCopySchema);
