import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const packagingBriefSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => `pkg-${randomUUID()}` },
    title: { type: String, required: true, trim: true },
    mood: { type: String, required: true, trim: true },
    colors: { type: [String], required: true, default: [] },
    typography: { type: String, required: true, trim: true },
    material: { type: String, required: true, trim: true },
    labelHierarchy: { type: [String], required: true, default: [] },
    labelDetails: { type: [String], required: true, default: [] },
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

for (const field of ['colors', 'labelHierarchy', 'labelDetails']) {
  packagingBriefSchema.path(field).validate(
    (items) => Array.isArray(items) && items.length > 0,
    `${field} requires at least one value.`,
  );
}

export default mongoose.model('PackagingBrief', packagingBriefSchema);
