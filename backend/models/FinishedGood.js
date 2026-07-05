import mongoose from 'mongoose';

const finishedGoodSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => `fg-${Date.now()}`,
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
