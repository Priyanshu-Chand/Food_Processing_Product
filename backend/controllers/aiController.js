import Product from '../models/Product.js';
import AiGeneration from '../models/AiGeneration.js';
import {
  generateAssistantAnswer,
  generateProductDescription as generateWithGemini,
} from '../services/geminiService.js';

const sendSuccess = (res, data, statusCode = 200, meta = {}) =>
  res.status(statusCode).json({ success: true, data, meta });

export const createProductDescription = async (req, res) => {
  const fields = ['productName', 'ingredients', 'weight', 'features', 'tone', 'category'];
  const payload = Object.fromEntries(fields.map((field) => [field, String(req.body?.[field] ?? '').trim()]));
  const missingFields = fields.filter((field) => !payload[field]);

  if (missingFields.length) {
    const error = new Error('Product description fields are required.');
    error.statusCode = 400;
    error.details = { missingFields };
    throw error;
  }

  if (Object.values(payload).some((value) => value.length > 1000)) {
    const error = new Error('Product description fields must be 1000 characters or fewer.');
    error.statusCode = 400;
    throw error;
  }

  const generated = await generateWithGemini(payload);
  await AiGeneration.create({ userId: req.user.id, ...payload, ...generated });
  sendSuccess(res, {
    ...generated,
    // Keep the existing frontend fields available for compatibility.
    tagline: generated.title,
    highlights: generated.sellingPoints,
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash',
  });
};

export const answerProductQuestion = async (req, res) => {
  const question = String(req.body?.question ?? '').trim();
  if (!question) {
    const error = new Error('A question is required.');
    error.statusCode = 400;
    throw error;
  }

  if (question.length > 1000) {
    const error = new Error('Question must be 1000 characters or fewer.');
    error.statusCode = 400;
    throw error;
  }

  const products = await Product.find().select(
    'name category origin weight price tagline highlights tone description',
  );
  const catalog = products.map((product) => product.toJSON());
  const answer = await generateAssistantAnswer(question, catalog);

  sendSuccess(res, answer, 200, { language: 'English + Hindi' });
};
