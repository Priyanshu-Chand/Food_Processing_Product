import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const rawMaterialSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => `rm-${randomUUID()}`,
    },
    item: {
      type: String,
      required: true,
      trim: true,
    },
    batch: {
      type: String,
      required: true,
      trim: true,
    },
    entryDate: {
      type: String,
      required: true,
      trim: true,
    },
    expiryDate: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: String,
      required: true,
      trim: true,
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

export default mongoose.model('RawMaterial', rawMaterialSchema);
