import mongoose from 'mongoose';

const rawMaterialSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => `rm-${Date.now()}`,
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
