import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const finishedGoodSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => `fg-${randomUUID()}`,
    },
    product: {
      type: String,
      required: true,
      trim: true,
    },
    productionDate: {
      type: String,
      required: true,
      trim: true,
    },
    stock: {
      type: String,
      required: true,
      trim: true,
    },
    shelfLifeDays: {
      type: Number,
      required: true,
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

export default mongoose.model('FinishedGood', finishedGoodSchema);
