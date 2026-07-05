import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());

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

const getAdminCredentials = () => ({
  username: process.env.ADMIN_USERNAME,
  password: process.env.ADMIN_PASSWORD,
});

const isValidAdminCredentials = (username, password) => {
  const credentials = getAdminCredentials();
  return Boolean(
    credentials.username &&
      credentials.password &&
      username === credentials.username &&
      password === credentials.password,
  );
};

const parseBasicAuth = (authorizationHeader = '') => {
  if (!authorizationHeader.startsWith('Basic ')) {
    return null;
  }

  try {
    const decoded = Buffer.from(authorizationHeader.slice(6), 'base64').toString('utf8');
    const separatorIndex = decoded.indexOf(':');
    if (separatorIndex === -1) {
      return null;
    }

    return {
      username: decoded.slice(0, separatorIndex),
      password: decoded.slice(separatorIndex + 1),
    };
  } catch {
    return null;
  }
};

const requireAdmin = (req, _res, next) => {
  const credentials = parseBasicAuth(req.headers.authorization);

  if (!credentials || !isValidAdminCredentials(credentials.username, credentials.password)) {
    next(createHttpError(401, 'Admin authentication required.'));
    return;
  }

  next();
};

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

  if ('priceValue' in payload && Number.isNaN(Number(payload.priceValue))) {
    throw createHttpError(400, 'Product priceValue must be numeric.');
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

  if ('shelfLifeDays' in payload && Number.isNaN(Number(payload.shelfLifeDays))) {
    throw createHttpError(400, 'Finished good shelfLifeDays must be numeric.');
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
        '/api/dashboard',
        '/api/inventory',
        '/api/inventory/raw-materials',
        '/api/inventory/finished-goods',
        '/api/packaging',
        '/api/ai-samples',
      ],
    },
    200,
  );
});

app.get('/api/health', (_req, res) => {
  sendSuccess(res, { status: 'ok', port, timestamp: new Date().toISOString() });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body ?? {};

  if (!username || !password) {
    throw createHttpError(400, 'Username and password are required.');
  }

  if (!isValidAdminCredentials(username, password)) {
    throw createHttpError(401, 'Invalid admin credentials.');
  }

  sendSuccess(res, {
    username,
    role: 'admin',
  });
});

app.get('/api/auth/verify', requireAdmin, (req, res) => {
  const credentials = parseBasicAuth(req.headers.authorization);
  sendSuccess(res, {
    username: credentials.username,
    role: 'admin',
  });
});

app.get('/api/products', async (_req, res) => {
  const products = await Product.find();
  sendSuccess(res, products, 200, {
    total: products.length,
    currency: 'INR',
    version: 'v1',
  });
});

app.get('/api/products/search', async (req, res) => {
  const query = String(req.query.q ?? '').trim();
  if (!query) {
    throw createHttpError(400, 'Search query `q` is required.');
  }

  const results = await Product.find({
    $or: [
      { name: { $regex: query, $options: 'i' } },
      { shortLabel: { $regex: query, $options: 'i' } },
      { category: { $regex: query, $options: 'i' } },
      { origin: { $regex: query, $options: 'i' } },
      { tagline: { $regex: query, $options: 'i' } },
      { description: { $regex: query, $options: 'i' } },
    ],
  });

  sendSuccess(res, results, 200, {
    total: results.length,
    query,
  });
});

app.get('/api/products/:id', async (req, res) => {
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

app.get('/api/dashboard', async (_req, res) => {
  const [products, rawMaterials, finishedGoods] = await Promise.all([
    Product.find(),
    RawMaterial.find(),
    FinishedGood.find(),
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
    },
    200,
    {
      generatedAt: new Date().toISOString(),
    },
  );
});

app.get('/api/inventory', async (_req, res) => {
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

app.get('/api/inventory/raw-materials', async (_req, res) => {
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

app.get('/api/inventory/finished-goods', async (_req, res) => {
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

app.get('/api/packaging', (_req, res) => {
  sendSuccess(res, initialPackagingBriefs, 200, {
    total: initialPackagingBriefs.length,
  });
});

app.get('/api/ai-samples', async (_req, res) => {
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
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal server error.';

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      details: error.details ?? null,
    },
  });
});

const startServer = async () => {
  await connectDB();
  await seedDatabase();

  app.listen(port, () => {
    console.log(`HimShakti API listening on http://localhost:${port}`);
  });
};

startServer();
