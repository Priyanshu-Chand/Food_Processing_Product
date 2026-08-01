import cors from 'cors';
import helmet from 'helmet';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import express from 'express';
import jwt from 'jsonwebtoken';
import passport from 'passport';
import path from 'path';
import rateLimit from 'express-rate-limit';
import { body, validationResult } from 'express-validator';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import configurePassport from './config/passport.js';
import aiRoutes from './routes/aiRoutes.js';
import {
  initialFinishedGoods,
  initialPackagingBriefs,
  initialProducts,
  initialRawMaterials,
  initialSalesSeries,
} from './data/seedData.js';
import FinishedGood from './models/FinishedGood.js';
import Product from './models/Product.js';
import RawMaterial from './models/RawMaterial.js';
import User from './models/User.js';
import AiGeneration from './models/AiGeneration.js';
import verifyToken, { requireRole } from './middleware/verifyToken.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const port = Number(process.env.PORT) || 5000;
const frontendOrigins = (process.env.FRONTEND_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean);
const isGoogleOAuthConfigured = configurePassport(passport);

app.use(
  helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }),
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || frontendOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(createHttpError(403, 'Origin is not allowed by CORS policy.'));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '100kb' }));

// Reject MongoDB operators and dotted paths before they can reach Mongoose.
const rejectUnsafeKeys = (value) => {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (key.startsWith('$') || key.includes('.')) throw createHttpError(400, 'Invalid request payload.');
    rejectUnsafeKeys(child);
  }
};
app.use((req, _res, next) => {
  try {
    rejectUnsafeKeys(req.body);
    rejectUnsafeKeys(req.query);
    next();
  } catch (error) { next(error); }
});
app.use(passport.initialize());

const createHttpError = (statusCode, message, details) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const sendSuccess = (res, data, statusCode = 200, meta = {}) =>
  res.status(statusCode).json({
    success: true,
    data,
    meta,
  });

const createPriceLabel = (priceValue) => `Rs ${priceValue}`;

const toJson = (document) => document.toJSON();

const requireAdmin = [verifyToken, requireRole('admin')];

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: 'Too many authentication attempts. Please try again later.',
      details: null,
    },
  },
});

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw createHttpError(500, 'JWT_SECRET is not configured.');
  }

  return process.env.JWT_SECRET;
};

const createAuthToken = (user) =>
  jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: '7d' },
  );

const serializeAuthUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  provider: user.provider,
  role: user.role,
});

const sendAuthSuccess = (res, user) => {
  const token = createAuthToken(user);

  sendSuccess(res, {
    token,
    user: serializeAuthUser(user),
  });
};

const handleValidationErrors = (req, _res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    next(
      createHttpError(
        400,
        'Validation failed.',
        errors.array().map((error) => ({
          field: error.path,
          message: error.msg,
        })),
      ),
    );
    return;
  }

  next();
};

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('email').isEmail().withMessage('A valid email is required.').normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.'),
];

const loginValidation = [
  body('email').isEmail().withMessage('A valid email is required.').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required.'),
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const validateProductPayload = (payload, { partial = false } = {}) => {
  const requiredFields = [
    'name',
    'shortLabel',
    'category',
    'origin',
    'weight',
    'priceValue',
    'tagline',
    'highlights',
    'tone',
    'imageGradient',
    'description',
  ];

  const missingFields = requiredFields.filter((field) => {
    if (partial && !(field in payload)) {
      return false;
    }

    if (field === 'highlights') {
      return !Array.isArray(payload[field]) || payload[field].length === 0;
    }

    return payload[field] === undefined || payload[field] === null || payload[field] === '';
  });

  if (missingFields.length) {
    throw createHttpError(400, 'Invalid product payload.', {
      missingFields,
    });
  }

  if ('priceValue' in payload && (!Number.isFinite(Number(payload.priceValue)) || Number(payload.priceValue) < 0)) {
    throw createHttpError(400, 'Product priceValue must be a non-negative number.');
  }
};

const validateRawMaterialPayload = (payload, { partial = false } = {}) => {
  const requiredFields = ['batch', 'item', 'entryDate', 'expiryDate', 'quantity'];
  const missingFields = requiredFields.filter((field) => {
    if (partial && !(field in payload)) {
      return false;
    }

    return payload[field] === undefined || payload[field] === null || payload[field] === '';
  });

  if (missingFields.length) {
    throw createHttpError(400, 'Invalid raw material payload.', {
      missingFields,
    });
  }

  if (['entryDate', 'expiryDate'].every((field) => field in payload)) {
    const entryDate = Date.parse(payload.entryDate);
    const expiryDate = Date.parse(payload.expiryDate);
    if (Number.isNaN(entryDate) || Number.isNaN(expiryDate) || expiryDate < entryDate) {
      throw createHttpError(400, 'Raw material dates are invalid.');
    }
  }
};

const validateFinishedGoodsPayload = (payload, { partial = false } = {}) => {
  const requiredFields = ['product', 'productionDate', 'shelfLifeDays', 'stock'];
  const missingFields = requiredFields.filter((field) => {
    if (partial && !(field in payload)) {
      return false;
    }

    return payload[field] === undefined || payload[field] === null || payload[field] === '';
  });

  if (missingFields.length) {
    throw createHttpError(400, 'Invalid finished goods payload.', {
      missingFields,
    });
  }

  if ('shelfLifeDays' in payload && (!Number.isInteger(Number(payload.shelfLifeDays)) || Number(payload.shelfLifeDays) < 1)) {
    throw createHttpError(400, 'Finished good shelfLifeDays must be a positive whole number.');
  }
  if ('productionDate' in payload && Number.isNaN(Date.parse(payload.productionDate))) {
    throw createHttpError(400, 'Finished good productionDate is invalid.');
  }
};

const normalizeProductPayload = (payload) => {
  const normalizedPayload = { ...payload };

  if ('priceValue' in normalizedPayload) {
    normalizedPayload.priceValue = Number(normalizedPayload.priceValue);
  }

  if (Array.isArray(normalizedPayload.highlights)) {
    normalizedPayload.highlights = normalizedPayload.highlights
      .map((item) => String(item).trim())
      .filter(Boolean);
  }

  return normalizedPayload;
};

const normalizeFinishedGoodPayload = (payload) => ({
  ...payload,
  shelfLifeDays:
    payload.shelfLifeDays === undefined ? payload.shelfLifeDays : Number(payload.shelfLifeDays),
});

const getDaysLeft = (dateString) => {
  const today = new Date();
  const targetDate = new Date(dateString);
  const difference = targetDate.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0);
  return Math.ceil(difference / (1000 * 60 * 60 * 24));
};

const getStatusLabel = (daysLeft) => {
  if (daysLeft < 7) {
    return 'Critical';
  }
  if (daysLeft < 15) {
    return 'Warning';
  }
  return 'Safe';
};

const getFinishedExpiryDate = (productionDate, shelfLifeDays) => {
  const date = new Date(productionDate);
  date.setDate(date.getDate() + Number(shelfLifeDays || 0));
  return date.toISOString().slice(0, 10);
};

const buildCategoryMix = (products) => {
  const counts = products.reduce((summary, product) => {
    const key = product.category;
    summary[key] = (summary[key] ?? 0) + 1;
    return summary;
  }, {});

  return Object.entries(counts).map(([name, value]) => ({ name, value }));
};

const buildInventoryStatus = (rawMaterials, finishedGoods) => {
  const statuses = [
    ...rawMaterials.map((item) => getStatusLabel(getDaysLeft(item.expiryDate))),
    ...finishedGoods.map((item) =>
      getStatusLabel(getDaysLeft(getFinishedExpiryDate(item.productionDate, item.shelfLifeDays))),
    ),
  ];

  return ['Safe', 'Warning', 'Critical'].map((label) => ({
    name: label,
    value: statuses.filter((status) => status === label).length,
  }));
};

const buildDashboardStats = (products, rawMaterials, finishedGoods) => {
  const latestSales = initialSalesSeries.at(-1) ?? { revenue: 0, orders: 0 };
  const warningCount =
    buildInventoryStatus(rawMaterials, finishedGoods).find((item) => item.name === 'Critical')?.value ?? 0;

  return [
    {
      label: 'Total Products',
      value: String(products.length),
      delta: `${new Set(products.map((product) => product.category)).size} active categories`,
    },
    {
      label: 'Monthly Revenue',
      value: createPriceLabel(latestSales.revenue),
      delta: '+18% from last month',
    },
    {
      label: 'Waste Alerts',
      value: `${warningCount}`,
      delta: warningCount ? 'Critical inventory needs attention' : 'No critical stock today',
    },
    {
      label: 'Orders',
      value: String(latestSales.orders),
      delta: 'Direct customer orders this month',
    },
  ];
};

const seedDatabase = async () => {
  const [productCount, rawMaterialCount, finishedGoodCount] = await Promise.all([
    Product.countDocuments(),
    RawMaterial.countDocuments(),
    FinishedGood.countDocuments(),
  ]);

  await Promise.all([
    productCount === 0 ? Product.insertMany(initialProducts) : Promise.resolve(),
    rawMaterialCount === 0 ? RawMaterial.insertMany(initialRawMaterials) : Promise.resolve(),
    finishedGoodCount === 0 ? FinishedGood.insertMany(initialFinishedGoods) : Promise.resolve(),
  ]);
};

app.get('/', (_req, res) => {
  sendSuccess(
    res,
    {
      message: 'HimShakti backend is running.',
      endpoints: [
        '/api/products',
        '/api/products/search?q=juice',
        '/api/auth/register',
        '/api/auth/login',
        '/api/auth/google',
        '/api/dashboard',
        '/api/inventory',
        '/api/inventory/raw-materials',
        '/api/inventory/finished-goods',
        '/api/packaging',
        '/api/ai-samples',
        '/api/ai/product-description',
        '/api/ai/chat',
      ],
    },
    200,
  );
});

app.get('/api/health', (_req, res) => {
  sendSuccess(res, { status: 'ok', port, timestamp: new Date().toISOString() });
});

app.post(
  '/api/auth/register',
  authLimiter,
  registerValidation,
  handleValidationErrors,
  async (req, res) => {
    const { name, email, password } = req.body;
    const normalizedEmail = email.toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      throw createHttpError(400, 'Email is already registered.');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      provider: 'local',
      role: 'user',
    });

    sendAuthSuccess(res, user);
  },
);

app.post(
  '/api/auth/login',
  authLimiter,
  loginValidation,
  handleValidationErrors,
  async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user || !user.password) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    sendAuthSuccess(res, user);
  },
);

app.get('/api/auth/google', (req, res, next) => {
  if (!isGoogleOAuthConfigured) {
    next(createHttpError(503, 'Google OAuth is not configured.'));
    return;
  }

  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false,
  })(req, res, next);
});

app.get('/api/auth/google/callback', (req, res, next) => {
  if (!isGoogleOAuthConfigured) {
    next(createHttpError(503, 'Google OAuth is not configured.'));
    return;
  }

  passport.authenticate('google', {
    session: false,
    failureRedirect: `${frontendOrigins[0]}/login?error=google`,
  })(req, res, next);
}, (req, res) => {
  const token = createAuthToken(req.user);
  const redirectUrl = new URL('/auth/google/success', frontendOrigins[0]);
  // A fragment is never sent to servers, avoiding JWT leakage through server logs and referrers.
  redirectUrl.hash = new URLSearchParams({ token }).toString();
  res.redirect(redirectUrl.toString());
});

app.get('/api/auth/verify', verifyToken, (req, res) => {
  sendSuccess(res, {
    user: req.user,
  });
});

// The landing page has a deliberately limited catalog; management APIs remain authenticated.
app.get('/api/public/products', async (_req, res) => {
  const products = await Product.find().select('name shortLabel category origin weight priceValue tagline highlights tone imageGradient description');
  sendSuccess(res, products, 200, { total: products.length, currency: 'INR' });
});

app.get('/api/products', verifyToken, async (_req, res) => {
  const products = await Product.find();
  sendSuccess(res, products, 200, {
    total: products.length,
    currency: 'INR',
    version: 'v1',
  });
});

app.get('/api/products/search', verifyToken, async (req, res) => {
  const query = String(req.query.q ?? '').trim();
  if (!query) {
    throw createHttpError(400, 'Search query `q` is required.');
  }

  const safeQuery = escapeRegex(query);
  const results = await Product.find({
    $or: [
      { name: { $regex: safeQuery, $options: 'i' } },
      { shortLabel: { $regex: safeQuery, $options: 'i' } },
      { category: { $regex: safeQuery, $options: 'i' } },
      { origin: { $regex: safeQuery, $options: 'i' } },
      { tagline: { $regex: safeQuery, $options: 'i' } },
      { description: { $regex: safeQuery, $options: 'i' } },
    ],
  });

  sendSuccess(res, results, 200, {
    total: results.length,
    query,
  });
});

app.get('/api/products/:id', verifyToken, async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw createHttpError(404, 'Product not found.');
  }

  sendSuccess(res, product);
});

app.post('/api/products', requireAdmin, async (req, res) => {
  validateProductPayload(req.body);
  const product = await Product.create(normalizeProductPayload(req.body));
  sendSuccess(res, product, 201);
});

app.put('/api/products/:id', requireAdmin, async (req, res) => {
  validateProductPayload(req.body, { partial: true });
  const product = await Product.findByIdAndUpdate(req.params.id, normalizeProductPayload(req.body), {
    new: true,
    runValidators: true,
  });
  if (!product) {
    throw createHttpError(404, 'Product not found.');
  }

  sendSuccess(res, product);
});

app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  const removed = await Product.findByIdAndDelete(req.params.id);
  if (!removed) {
    throw createHttpError(404, 'Product not found.');
  }

  res.status(204).send();
});

app.get('/api/dashboard', verifyToken, async (_req, res) => {
  const [products, rawMaterials, finishedGoods] = await Promise.all([
    Product.find(),
    RawMaterial.find(),
    FinishedGood.find(),
  ]);
  const [user, aiGenerations] = await Promise.all([
    User.findById(_req.user.id).select('name email provider'),
    AiGeneration.find({ userId: _req.user.id }).sort({ createdAt: -1 }).limit(5),
  ]);
  const productData = products.map(toJson);
  const rawMaterialData = rawMaterials.map(toJson);
  const finishedGoodData = finishedGoods.map(toJson);

  sendSuccess(
    res,
    {
      stats: buildDashboardStats(productData, rawMaterialData, finishedGoodData),
      salesSeries: initialSalesSeries,
      categoryMix: buildCategoryMix(productData),
      inventoryStatus: buildInventoryStatus(rawMaterialData, finishedGoodData),
      user: user ? serializeAuthUser(user) : null,
      aiGenerationCount: await AiGeneration.countDocuments({ userId: _req.user.id }),
      inventoryCount: rawMaterialData.length + finishedGoodData.length,
      recentProducts: productData.slice(-5).reverse(),
      recentAiDescriptions: aiGenerations.map((generation) => generation.toJSON()),
    },
    200,
    {
      generatedAt: new Date().toISOString(),
    },
  );
});

app.get('/api/inventory', verifyToken, async (_req, res) => {
  const [rawMaterials, finishedGoods] = await Promise.all([RawMaterial.find(), FinishedGood.find()]);
  sendSuccess(
    res,
    {
      rawMaterials,
      finishedGoods,
    },
    200,
    {
      warehouse: 'Haldwani Unit',
      refreshable: true,
    },
  );
});

app.get('/api/inventory/raw-materials', verifyToken, async (_req, res) => {
  const entries = await RawMaterial.find();
  sendSuccess(res, entries, 200, {
    total: entries.length,
  });
});

app.post('/api/inventory/raw-materials', requireAdmin, async (req, res) => {
  validateRawMaterialPayload(req.body);
  const entry = await RawMaterial.create(req.body);
  sendSuccess(res, entry, 201);
});

app.put('/api/inventory/raw-materials/:id', requireAdmin, async (req, res) => {
  validateRawMaterialPayload(req.body, { partial: true });
  const entry = await RawMaterial.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!entry) {
    throw createHttpError(404, 'Raw material entry not found.');
  }

  sendSuccess(res, entry);
});

app.delete('/api/inventory/raw-materials/:id', requireAdmin, async (req, res) => {
  const removed = await RawMaterial.findByIdAndDelete(req.params.id);
  if (!removed) {
    throw createHttpError(404, 'Raw material entry not found.');
  }

  res.status(204).send();
});

app.get('/api/inventory/finished-goods', verifyToken, async (_req, res) => {
  const entries = await FinishedGood.find();
  sendSuccess(res, entries, 200, {
    total: entries.length,
  });
});

app.post('/api/inventory/finished-goods', requireAdmin, async (req, res) => {
  validateFinishedGoodsPayload(req.body);
  const entry = await FinishedGood.create(normalizeFinishedGoodPayload(req.body));
  sendSuccess(res, entry, 201);
});

app.put('/api/inventory/finished-goods/:id', requireAdmin, async (req, res) => {
  validateFinishedGoodsPayload(req.body, { partial: true });
  const entry = await FinishedGood.findByIdAndUpdate(
    req.params.id,
    normalizeFinishedGoodPayload(req.body),
    {
      new: true,
      runValidators: true,
    },
  );
  if (!entry) {
    throw createHttpError(404, 'Finished goods entry not found.');
  }

  sendSuccess(res, entry);
});

app.delete('/api/inventory/finished-goods/:id', requireAdmin, async (req, res) => {
  const removed = await FinishedGood.findByIdAndDelete(req.params.id);
  if (!removed) {
    throw createHttpError(404, 'Finished goods entry not found.');
  }

  res.status(204).send();
});

app.get('/api/packaging', verifyToken, (_req, res) => {
  sendSuccess(res, initialPackagingBriefs, 200, {
    total: initialPackagingBriefs.length,
  });
});

app.use('/api/ai', aiRoutes);

app.get('/api/ai-samples', verifyToken, async (_req, res) => {
  const products = await Product.find();
  const samples = products.map((product) => ({
    name: product.name,
    weight: product.weight,
    tone: product.tone,
    description: product.description,
  }));

  sendSuccess(res, samples, 200, {
    total: samples.length,
  });
});

app.use((_req, _res, next) => {
  next(createHttpError(404, 'Route not found.'));
});

app.use((error, _req, res, _next) => {
  if (error.name === 'CastError') {
    res.status(400).json({ success: false, error: { message: 'Invalid resource identifier.', details: null } });
    return;
  }
  if (error.code === 11000 && error.keyPattern?.email) {
    res.status(400).json({
      success: false,
      error: {
        message: 'Email is already registered.',
        details: null,
      },
    });
    return;
  }

  const statusCode = error.statusCode || 500;
  const message = statusCode >= 500 ? 'Internal server error.' : error.message || 'Request failed.';

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      details: error.details ?? null,
    },
  });
});

const startServer = async () => {
  for (const requiredVariable of ['MONGO_URI', 'JWT_SECRET']) {
    if (!process.env[requiredVariable]) throw new Error(`${requiredVariable} must be configured.`);
  }
  if (process.env.NODE_ENV === 'production' && frontendOrigins.length === 0) {
    throw new Error('FRONTEND_ORIGIN must be configured in production.');
  }
  await connectDB();
  const adminEmail = process.env.ADMIN_EMAIL || process.env.ADMIN_USERNAME;
  if (adminEmail && process.env.ADMIN_PASSWORD) {
    const email = adminEmail.toLowerCase();
    const existingAdmin = await User.findOne({ email });
    if (!existingAdmin) {
      await User.create({ name: process.env.ADMIN_NAME || 'Administrator', email, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12), provider: 'local', role: 'admin' });
    } else if (existingAdmin.role !== 'admin') {
      existingAdmin.role = 'admin';
      await existingAdmin.save();
    }
  }
  await seedDatabase();

  app.listen(port, () => {
    console.log(`HimShakti API listening on port ${port}`);
  });
};

startServer();
