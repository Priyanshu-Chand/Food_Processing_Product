# HimShakti Digital Growth Platform

Full-stack React and Express platform for HimShakti food product growth workflows, including products, inventory, packaging briefs, dashboard metrics, and AI sample prompts.

## Week 8 Features

- Frontend screens are connected to the live Express/MongoDB APIs with shared loading and error handling.
- Authenticated dashboard shows the signed-in user, product and inventory totals, AI generation count, recent products, and recent AI descriptions.
- Product and inventory create, read, update, and delete workflows include validation, confirmation prompts, refresh-safe state updates, and toast feedback.
- AI Product Description Studio sends all five required fields to Gemini through the protected `/api/ai/product-description` endpoint and stores generated descriptions for dashboard history.
- Responsive layouts include mobile empty states for products, inventory, packaging, and AI samples.
- `src/components/ErrorBoundary.jsx` prevents render failures from becoming a blank screen, and reusable API functions live in `src/services/api.js`.

## Tech Stack

- Frontend: React, Vite, Tailwind CSS
- Backend: Node.js, Express
- Database: MongoDB Atlas
- ODM: Mongoose
- Authentication: JWT, bcrypt, Passport Google OAuth

## Why MongoDB

MongoDB was selected because HimShakti data is document-oriented and operationally flexible. Product catalogs, raw material batches, finished goods stock, and packaging metadata can evolve without rigid relational migrations, while MongoDB Atlas provides managed hosting, backups, monitoring, and easy cloud deployment for the Week 5 backend.

## Backend Setup

Create `backend/.env` in the backend folder using this format:

```env
MONGO_URI=your_connection_string_here
PORT=5000
JWT_SECRET=replace_with_a_long_random_secret
FRONTEND_ORIGIN=http://localhost:5173
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash
```

Install and start the backend:

```bash
cd backend
npm install
npm run dev
```

The API runs at `http://localhost:5000` and keeps the existing frontend API paths under `/api`.

Authentication uses MongoDB users, bcrypt password hashing with 10 salt rounds, and JWTs that expire after 7 days. Register at `/register`, log in at `/login`, and the frontend stores the issued JWT in localStorage. Protected admin routes redirect unauthenticated users to `/login`; logout removes the token and returns to `/login`.

Dashboard, inventory, packaging, AI samples, and write operations for products and inventory require an `Authorization: Bearer <token>` header. Public product catalog reads remain available for the customer storefront.

Registration and login are validated with `express-validator` and rate-limited to 5 requests per 15 minutes per IP.

## Orders, invoices, and free delivery channels

Customer checkout is public; it does not require an account. The backend validates quantities, loads the current products from MongoDB, calculates every line total and the final total itself, then saves the invoice in the `Order` collection. Browser-submitted prices and totals are ignored. Only an authenticated admin can read the fulfilment queue or change an order status.

Set these backend environment variables to enable the final delivery channels:

```env
BUSINESS_WHATSAPP_NUMBER=919999999999
BUSINESS_UPI_ID=your-business@upi
OWNER_EMAIL=owner@example.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-gmail-address@gmail.com
SMTP_PASS=your-16-character-google-app-password
SMTP_FROM=HimShakti Orders <your-gmail-address@gmail.com>
```

Gmail SMTP and the Nodemailer package are free for low-volume transactional mail. Turn on two-step verification for the sending Gmail account and create a Google **App Password**; never use or share the normal Gmail password. Add these values only in `backend/.env` locally and the backend host's encrypted environment-variable screen—do not commit them or paste them in chat.

## Product photos

The admin Product Catalog includes **Find safe photo** for one product and **Add safe photos** for existing products without a photo. This is an optional Unsplash integration and requires a free developer access key kept only on the backend:

```env
UNSPLASH_ACCESS_KEY=your-unsplash-access-key
```

Photo suggestions are requested server-side with the provider's high content filter and are attributed on the product card. Catalog text containing adult or sexual terms is rejected by the API. An admin can instead paste an approved HTTPS image URL and review every photo before publishing.

After checkout, the customer explicitly opens a prefilled WhatsApp message containing the complete invoice, delivery address, and preparation list for the owner. This user-confirmed handoff is free. WhatsApp does not provide free server-side automatic sending, so the app must not claim that it can send a message automatically without a paid WhatsApp Business provider.

## Google OAuth Setup

Create Google OAuth credentials in Google Cloud Console and add this redirect URI:

```text
http://localhost:5000/api/auth/google/callback
```

Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` in `backend/.env`. The login and register pages include Google sign-in. After a successful Google login, the backend creates or finds the user in MongoDB, issues a JWT, and redirects to the frontend callback route.

## Frontend Setup

Install and start the React app from the project root:

```bash
npm install
npm run dev
```

The frontend uses `VITE_API_URL` for deployed environments. For local development, copy `.env.development.example` to `.env.development` and configure `VITE_DEV_API_TARGET` so Vite proxies `/api` to the backend.

## Deployment

Deploy `backend/` as a Node web service (the included `render.yaml` is ready for Render). Configure `MONGO_URI`, `JWT_SECRET`, `FRONTEND_ORIGIN`, `GEMINI_API_KEY`, and the Google OAuth variables in the backend host. Set `FRONTEND_ORIGIN` to the exact deployed frontend URL, without a trailing slash.

Deploy the repository root to Vercel. Before building, set `VITE_API_URL` to the deployed backend URL with `/api` appended, for example `https://your-api.onrender.com/api`. Vite embeds this value at build time, so redeploy the frontend after changing it. The included `vercel.json` makes React Router deep links resolve to the app.

## Database Schema

### Product

Stores catalog items displayed across customer and admin product screens.

- `name`
- `shortLabel`
- `category`
- `origin`
- `weight`
- `priceValue`
- `tagline`
- `highlights`
- `tone`
- `imageGradient`
- `description`
- `timestamps`

The API also returns virtual `id` and `price` fields to preserve the existing frontend response structure.

### RawMaterial

Stores incoming ingredient and batch inventory.

- `item`
- `batch`
- `entryDate`
- `expiryDate`
- `quantity`
- `timestamps`

### FinishedGood

Stores production stock ready for sale or dispatch.

- `product`
- `productionDate`
- `stock`
- `shelfLifeDays`
- `timestamps`

### User

Stores local and Google OAuth users for authenticated access.

- `name`
- `email`
- `password`
- `googleId`
- `provider`
- `timestamps`

### Order

Stores a server-calculated invoice and fulfilment state.

- `invoiceNumber`
- `customer` (name, phone, email, address)
- `items` (product snapshot, quantity, verified price, line total)
- `totalAmount`
- `paymentMethod` (`cod` or `upi`)
- `paymentStatus`
- `orderStatus`
- `timestamps`

## Schema Diagram

```text
[Schema diagram placeholder]

Product
  |-- Dashboard category mix
  |-- AI Samples
  |-- Product catalog

RawMaterial
  |-- Inventory
  |-- Dashboard waste alerts

FinishedGood
  |-- Inventory
  |-- Dashboard waste alerts
```

## Seed Data

On startup, the backend checks the Product, RawMaterial, and FinishedGood collections. If a collection is empty, it inserts the existing HimShakti sample data once. Existing collections are left untouched, so seed data is not duplicated.

## API Endpoints

- `GET /api/products`
- `GET /api/products/search?q=juice`
- `GET /api/products/:id`
- `POST /api/products`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/verify`
- `GET /api/auth/google`
- `GET /api/auth/google/callback`
- `GET /api/dashboard`
- `GET /api/inventory`
- `GET /api/inventory/raw-materials`
- `POST /api/inventory/raw-materials`
- `PUT /api/inventory/raw-materials/:id`
- `DELETE /api/inventory/raw-materials/:id`
- `GET /api/inventory/finished-goods`
- `POST /api/inventory/finished-goods`
- `PUT /api/inventory/finished-goods/:id`
- `DELETE /api/inventory/finished-goods/:id`
- `GET /api/packaging`
- `GET /api/ai-samples`
- `POST /api/ai/product-description` (authenticated; accepts `productName`, `ingredients`, `weight`, `features`, and `tone`)
- `POST /api/ai/chat` (public, rate-limited; accepts a `question` and answers in English and Hindi using the product catalog)
- `POST /api/orders` (public, rate-limited; creates a server-calculated invoice)
- `GET /api/admin/orders` (admin only)
- `PATCH /api/admin/orders/:id/status` (admin only)

## Database Schema

![Database Schema](db.jpeg)
