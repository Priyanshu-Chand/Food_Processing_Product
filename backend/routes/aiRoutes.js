import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import verifyToken from '../middleware/verifyToken.js';
import { answerProductQuestion, createProductDescription } from '../controllers/aiController.js';

const router = Router();

const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: 'Too many assistant questions. Please try again later.',
      details: null,
    },
  },
});

router.post('/product-description', verifyToken, createProductDescription);
// Customer-facing food questions are intentionally public; rate limiting protects the AI provider.
router.post('/chat', chatLimiter, answerProductQuestion);

export default router;
