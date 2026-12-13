import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    weight: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1, max: 50 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => `ord-${randomUUID()}` },
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    customer: {
      name: { type: String, required: true, trim: true, maxlength: 100 },
      phone: { type: String, required: true, trim: true, maxlength: 20 },
      email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
      address: { type: String, required: true, trim: true, maxlength: 500 },
    },
    items: { type: [orderItemSchema], required: true, validate: [(items) => items.length > 0, 'At least one item is required.'] },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, required: true, enum: ['cod', 'upi'] },
    paymentStatus: { type: String, required: true, enum: ['pending'], default: 'pending' },
    orderStatus: {
      type: String,
      required: true,
      enum: ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'],
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret._id;
        return ret;
      },
    },
  },
);

export default mongoose.model('Order', orderSchema);
