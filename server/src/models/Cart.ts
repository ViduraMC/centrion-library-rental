import { model, Schema } from 'mongoose';
import { FORMATS } from '../constants/index.js';

const cartItemSchema = new Schema({
  book: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
  format: { type: String, enum: FORMATS, required: true },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
});

const cartSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: [cartItemSchema],
  },
  // Two simultaneous edits of one cart must not silently overwrite each other.
  { timestamps: true, optimisticConcurrency: true },
);

export const Cart = model('Cart', cartSchema);
