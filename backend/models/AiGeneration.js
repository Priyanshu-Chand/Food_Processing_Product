import mongoose from 'mongoose';

const aiGenerationSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    productName: { type: String, required: true, trim: true },
    tone: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    ingredients: { type: String, required: true, trim: true },
    weight: { type: String, required: true, trim: true },
    features: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    sellingPoints: { type: [String], default: [] },
    targetAudience: { type: String, default: '' },
    suggestedTagline: { type: String, default: '' },
    storageAdvice: { type: String, default: '' },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model('AiGeneration', aiGenerationSchema);
