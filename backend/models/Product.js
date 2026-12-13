import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const createPriceLabel = (priceValue) => `Rs ${priceValue}`;

const productSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => `prd-${randomUUID()}`,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    shortLabel: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    origin: {
      type: String,
      required: true,
      trim: true,
    },
    weight: {
      type: String,
      required: true,
      trim: true,
    },
    priceValue: {
      type: Number,
      required: true,
    },
    tagline: {
      type: String,
      required: true,
      trim: true,
    },
    highlights: {
      type: [String],
      required: true,
      default: [],
    },
    tone: {
      type: String,
      required: true,
      trim: true,
    },
    imageGradient: {
      type: String,
      required: true,
      trim: true,
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    imageAlt: {
      type: String,
      default: '',
      trim: true,
      maxlength: 220,
    },
    imageSearchQuery: {
      type: String,
      default: '',
      trim: true,
      maxlength: 180,
    },
    imageAttribution: {
      photographer: { type: String, default: '', trim: true, maxlength: 160 },
      profileUrl: { type: String, default: '', trim: true, maxlength: 2000 },
      photoUrl: { type: String, default: '', trim: true, maxlength: 2000 },
    },
    description: {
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

productSchema.virtual('price').get(function getPrice() {
  return createPriceLabel(this.priceValue);
});

productSchema.pre('validate', function cleanHighlights() {
  if (Array.isArray(this.highlights)) {
    this.highlights = this.highlights.map((item) => String(item).trim()).filter(Boolean);
  }
});

export default mongoose.model('Product', productSchema);
