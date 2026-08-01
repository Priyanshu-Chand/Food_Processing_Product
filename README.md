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

## Database Schema

![Database Schema](db.jpeg)
