# HimShakti Digital Growth Platform

Full-stack React and Express platform for HimShakti food product growth workflows, including products, inventory, packaging briefs, dashboard metrics, and AI sample prompts.

## Tech Stack

- Frontend: React, Vite, Tailwind CSS
- Backend: Node.js, Express
- Database: MongoDB Atlas
- ODM: Mongoose

## Why MongoDB

MongoDB was selected because HimShakti data is document-oriented and operationally flexible. Product catalogs, raw material batches, finished goods stock, and packaging metadata can evolve without rigid relational migrations, while MongoDB Atlas provides managed hosting, backups, monitoring, and easy cloud deployment for the Week 5 backend.

## Backend Setup

Create `backend/.env` in the backend folder using this format:

```env
MONGO_URI=your_connection_string_here
PORT=5000
ADMIN_USERNAME=your_admin_username
ADMIN_PASSWORD=your_admin_password
```

Install and start the backend:

```bash
cd backend
npm install
npm run dev
```

The API runs at `http://localhost:5000` and keeps the existing frontend API paths under `/api`.

Admin routes use credentials from `backend/.env`. The frontend login page at `/admin/login` verifies the username and password with the backend, and admin create, update, and delete requests include those credentials for server-side validation.

## Frontend Setup

Install and start the React app from the project root:

```bash
npm install
npm run dev
```

The frontend defaults to `http://localhost:5000/api` through `src/lib/api.js`, so no route changes are required.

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

## Database Schema

![Database Schema](db.jpeg)
