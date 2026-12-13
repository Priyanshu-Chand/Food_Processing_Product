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
import PackagingBrief from './models/PackagingBrief.js';
import Product from './models/Product.js';
import RawMaterial from './models/RawMaterial.js';
import User from './models/User.js';
import AiGeneration from './models/AiGeneration.js';
import Order from './models/Order.js';
import verifyToken, { requireRole } from './middleware/verifyToken.js';
import { sendOrderInvoice } from './services/orderEmailService.js';
import { findSafeProductPhoto } from './services/unsplashService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
// Render and other managed hosts sit behind a reverse proxy; this keeps rate-limit client IPs correct.
app.set('trust proxy', 1);
const port = Number(process.env.PORT) || 5000;
const frontendOrigins = (process.env.FRONTEND_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);
const isGoogleOAuthConfigured = configurePassport(passport);
const businessWhatsAppNumber = String(process.env.BUSINESS_WHATSAPP_NUMBER || '918384821028').replace(/\D/g, '');
const businessPhoneDisplay = process.env.BUSINESS_PHONE_DISPLAY || '+91 83848 21028';
const businessUpiId = String(process.env.BUSINESS_UPI_ID || '').trim();

app.use(
  helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }),
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || frontendOrigins.includes(origin.replace(/\/$/, ''))) {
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

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: 'Too many order attempts. Please try again later.', details: null },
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
  // Customer accounts use email; the one configured owner account may use ADMIN_USERNAME.
  body('email').trim().isLength({ min: 1, max: 254 }).withMessage('Email or admin ID is required.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

const orderValidation = [
  body('items').isArray({ min: 1, max: 20 }).withMessage('Add between 1 and 20 products to your order.'),
  body('items.*.productId').isString().trim().isLength({ min: 1, max: 100 }).withMessage('Invalid product.'),
  body('items.*.quantity').isInt({ min: 1, max: 50 }).withMessage('Quantity must be between 1 and 50.'),
  body('customer.name').trim().isLength({ min: 2, max: 100 }).withMessage('Enter your name.'),
  body('customer.phone').trim().matches(/^[+0-9()\s-]{7,20}$/).withMessage('Enter a valid phone number.'),
  body('customer.email').isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  body('customer.address').trim().isLength({ min: 8, max: 500 }).withMessage('Enter a complete delivery address.'),
  body('paymentMethod').isIn(['cod', 'upi']).withMessage('Choose Cash on Delivery or UPI.'),
];

const orderStatusValidation = [
  body('orderStatus').isIn(['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'])
    .withMessage('Invalid order status.'),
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

  const catalogText = ['name', 'shortLabel', 'category', 'origin', 'tagline', 'tone', 'description', 'imageSearchQuery']
    .map((field) => payload[field])
    .concat(Array.isArray(payload.highlights) ? payload.highlights : [])
    .filter(Boolean)
    .join(' ');
  if (/\b(adult|porn(?:ography)?|sexual|sex|nude|nudity|escort|fetish|onlyfans|xxx|viagra)\b/i.test(catalogText)) {
    throw createHttpError(400, 'This catalog accepts family-friendly food products only.');
  }

  if ('imageUrl' in payload && payload.imageUrl) {
    try {
      const imageUrl = new URL(payload.imageUrl);
      if (imageUrl.protocol !== 'https:' || payload.imageUrl.length > 2000) throw new Error();
    } catch {
      throw createHttpError(400, 'Product image URL must be a valid HTTPS URL.');
    }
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

const validatePackagingPayload = (payload, { partial = false } = {}) => {
  const requiredFields = ['title', 'mood', 'colors', 'typography', 'material', 'labelHierarchy', 'labelDetails'];
  const missingFields = requiredFields.filter((field) => {
    if (partial && !(field in payload)) return false;
    return Array.isArray(payload[field]) ? payload[field].length === 0 : !String(payload[field] ?? '').trim();
  });
  if (missingFields.length) throw createHttpError(400, 'Invalid packaging payload.', { missingFields });
};

const normalizePackagingPayload = (payload) => {
  const normalized = { ...payload };
  for (const field of ['colors', 'labelHierarchy', 'labelDetails']) {
    if (Array.isArray(normalized[field])) {
      normalized[field] = normalized[field].map((item) => String(item).trim()).filter(Boolean);
    }
  }
  return normalized;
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

const populateMissingProductImages = async () => {
  if (!process.env.UNSPLASH_ACCESS_KEY) return { updatedCount: 0, failures: [] };

  const products = await Product.find({ $or: [{ imageUrl: '' }, { imageUrl: null }, { imageUrl: { $exists: false } }] }).limit(20);
  const failures = [];
  let updatedCount = 0;

  for (const product of products) {
    try {
      const image = await findSafeProductPhoto({ name: product.name, category: product.category, imageSearchQuery: product.imageSearchQuery });
      await Product.findByIdAndUpdate(product.id, { $set: image }, { runValidators: true });
      updatedCount += 1;
    } catch (error) {
      failures.push(product.name);
      console.error(`Product image suggestion failed for ${product.id}: ${error.message}`);
    }
  }

  return { updatedCount, failures };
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
  const [productCount, rawMaterialCount, finishedGoodCount, packagingCount] = await Promise.all([
    Product.countDocuments(),
    RawMaterial.countDocuments(),
    FinishedGood.countDocuments(),
    PackagingBrief.countDocuments(),
  ]);

  await Promise.all([
    productCount === 0
      ? Product.insertMany(initialProducts)
      : Product.find({ _id: { $in: initialProducts.map((product) => product._id) } }).select('_id').then((existingProducts) => {
        const existingIds = new Set(existingProducts.map((product) => product.id));
        const missingProducts = initialProducts.filter((product) => !existingIds.has(product._id));
        return missingProducts.length ? Product.insertMany(missingProducts) : Promise.resolve();
      }),
    rawMaterialCount === 0 ? RawMaterial.insertMany(initialRawMaterials) : Promise.resolve(),
    finishedGoodCount === 0 ? FinishedGood.insertMany(initialFinishedGoods) : Promise.resolve(),
    packagingCount === 0 ? PackagingBrief.insertMany(initialPackagingBriefs) : Promise.resolve(),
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
        '/api/orders',
        '/api/admin/orders',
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

app.get('/api/public/contact', (_req, res) => {
  sendSuccess(res, {
    phone: businessPhoneDisplay,
    whatsappNumber: businessWhatsAppNumber,
    address: process.env.BUSINESS_ADDRESS || 'Haldwani, Uttarakhand, India',
    upiId: businessUpiId,
  });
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
  const products = await Product.find().select('name shortLabel category origin weight priceValue tagline highlights tone imageGradient imageUrl imageAlt imageAttribution description');
  sendSuccess(res, products, 200, { total: products.length, currency: 'INR' });
});

// Customer prices and totals are deliberately calculated from the database, never accepted from the browser.
app.post('/api/orders', orderLimiter, orderValidation, handleValidationErrors, async (req, res) => {
  const requestedItems = req.body.items;
  const productIds = [...new Set(requestedItems.map((item) => item.productId))];
  const products = await Product.find({ _id: { $in: productIds } });
  const productById = new Map(products.map((product) => [product.id, product]));

  if (productById.size !== productIds.length) {
    throw createHttpError(400, 'One or more selected products are no longer available. Refresh your cart and try again.');
  }

  const items = requestedItems.map(({ productId, quantity }) => {
    const product = productById.get(productId);
    const safeQuantity = Number(quantity);
    const unitPrice = Number(product.priceValue);
    return {
      productId: product.id,
      name: product.name,
      weight: product.weight,
      quantity: safeQuantity,
      unitPrice,
      lineTotal: unitPrice * safeQuantity,
    };
  });
  const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const invoiceNumber = `HS-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const order = await Order.create({
    invoiceNumber,
    customer: req.body.customer,
    items,
    totalAmount,
    paymentMethod: req.body.paymentMethod,
  });

  let emailDelivered = false;
  try {
    const emailResult = await sendOrderInvoice(order);
    emailDelivered = emailResult.sent;
  } catch (error) {
    // Email is an optional delivery channel; a mail provider outage must not lose a paid/placed order.
    console.error(`Invoice email failed for ${order.invoiceNumber}: ${error.message}`);
  }

  sendSuccess(res, { order, emailDelivered }, 201);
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
  const payload = normalizeProductPayload(req.body);
  // New catalog entries automatically receive a safe photo when the optional free provider is configured.
  if (!payload.imageUrl && process.env.UNSPLASH_ACCESS_KEY) {
    try {
      Object.assign(payload, await findSafeProductPhoto({ name: payload.name, category: payload.category, imageSearchQuery: payload.imageSearchQuery }));
    } catch (error) {
      // A temporary image-provider failure should never stop an admin from publishing a valid food product.
      console.error(`Automatic product image suggestion failed for ${payload.name}: ${error.message}`);
    }
  }
  const product = await Product.create(payload);
  sendSuccess(res, product, 201);
});

app.post('/api/products/suggest-image', requireAdmin, async (req, res) => {
  const name = String(req.body.name ?? '').trim();
  const category = String(req.body.category ?? '').trim();
  if (!name || !category) throw createHttpError(400, 'Product name and category are required to find an image.');
  validateProductPayload({
    name,
    shortLabel: name,
    category,
    origin: 'Image search',
    weight: '1',
    priceValue: 0,
    tagline: name,
    highlights: ['Food'],
    tone: 'Safe',
    imageGradient: 'from-[#2D6A4F] via-[#7EA172] to-[#E2B870]',
    description: name,
  });
  const image = await findSafeProductPhoto({ name, category, imageSearchQuery: String(req.body.imageSearchQuery ?? '').trim() });
  sendSuccess(res, image);
});

app.post('/api/products/backfill-images', requireAdmin, async (_req, res) => {
  sendSuccess(res, await populateMissingProductImages());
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

app.get('/api/admin/orders', requireAdmin, async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 }).limit(250);
  sendSuccess(res, orders, 200, { total: orders.length });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, orderStatusValidation, handleValidationErrors, async (req, res) => {
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { orderStatus: req.body.orderStatus },
    { new: true, runValidators: true },
  );
  if (!order) throw createHttpError(404, 'Order not found.');
  sendSuccess(res, order);
});

app.get('/api/dashboard', verifyToken, async (_req, res) => {
  const [products, rawMaterials, finishedGoods] = await Promise.all([
    Product.find(),
    RawMaterial.find(),
    FinishedGood.find(),
  ]);
  const [user, aiGenerations] = await Promise.all([
    User.findById(_req.user.id).select('name email provider role'),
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

app.get('/api/packaging', verifyToken, async (_req, res) => {
  const briefs = await PackagingBrief.find().sort({ createdAt: -1 });
  sendSuccess(res, briefs, 200, {
    total: briefs.length,
  });
});

app.post('/api/packaging', requireAdmin, async (req, res) => {
  validatePackagingPayload(req.body);
  const brief = await PackagingBrief.create(normalizePackagingPayload(req.body));
  sendSuccess(res, brief, 201);
});

app.put('/api/packaging/:id', requireAdmin, async (req, res) => {
  validatePackagingPayload(req.body, { partial: true });
  const brief = await PackagingBrief.findByIdAndUpdate(req.params.id, normalizePackagingPayload(req.body), {
    new: true,
    runValidators: true,
  });
  if (!brief) throw createHttpError(404, 'Packaging brief not found.');
  sendSuccess(res, brief);
});

app.delete('/api/packaging/:id', requireAdmin, async (req, res) => {
  const brief = await PackagingBrief.findByIdAndDelete(req.params.id);
  if (!brief) throw createHttpError(404, 'Packaging brief not found.');
  res.status(204).send();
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

  console.error('[API ERROR]', {
    statusCode: error.statusCode,
    message: error.message,
    stack: error.stack,
  });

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
    // Existing products get a one-time, persisted safe-photo backfill after startup.
    populateMissingProductImages()
      .then(({ updatedCount, failures }) => {
        if (updatedCount) console.log(`Saved safe product images for ${updatedCount} catalog item(s).`);
        if (failures.length) console.warn(`No safe image saved for: ${failures.join(', ')}`);
      })
      .catch((error) => console.error(`Product image backfill could not start: ${error.message}`));
  });
};

startServer();
