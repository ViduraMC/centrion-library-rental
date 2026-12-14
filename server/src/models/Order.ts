import { model, Schema, type InferSchemaType, type Types } from 'mongoose';
import { FORMATS } from '../constants/index.js';

// Title, author and fee are copied from the book, so later edits never change a past order.
const orderItemSchema = new Schema(
  {
    book: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
    title: { type: String, required: true },
    author: { type: String, required: true },
    format: { type: String, enum: FORMATS, required: true },
    quantity: { type: Number, required: true, min: 1 },
    rentalFeeCents: { type: Number, required: true, min: 1 },
    // The exact copies that were handed out.
    barcodes: { type: [String], required: true },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    // How the library reaches the customer about this rental.
    contactPhone: { type: String, required: true },
    items: { type: [orderItemSchema], required: true },
    totalFeeCents: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true },
    orderDate: { type: Date, required: true },
    dueDate: { type: Date, required: true },
  },
  { timestamps: true },
);

orderSchema.index({ user: 1, orderDate: -1 });
orderSchema.index({ orderDate: -1 });
orderSchema.index({ dueDate: 1 });

export type OrderItemRecord = InferSchemaType<typeof orderItemSchema>;
export type OrderRecord = InferSchemaType<typeof orderSchema> & { _id: Types.ObjectId };

export const Order = model('Order', orderSchema);
