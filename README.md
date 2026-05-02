# Logistics — Shop Inventory App

A mobile-first QR-scanning inventory app. Built for the *Building with AI* workshop demo.

**One owner. One phone. QR codes do the rest.**

- 📷 **Scan in** to add stock (with price)
- 📷 **Scan out** to record a sale
- 📊 **Dashboard** updates in real time

Stack: Next.js 14 (App Router), TypeScript, Tailwind CSS, MongoDB Atlas (Mongoose), html5-qrcode, Recharts. Deploys to Vercel as a single project.

---

## Quick start (local)

```bash
git clone <this-repo>
cd logistics-app
npm install
cp .env.example .env.local        # paste your MONGODB_URI
npm run dev                        # http://localhost:3000
```

The camera requires HTTPS on most phones — for mobile testing locally, use `vercel dev` after deploying once, or tunnel via `cloudflared`/`ngrok`.

## Deploy (Vercel + MongoDB Atlas)

### 1. MongoDB Atlas (free)

1. Create an account at https://www.mongodb.com/atlas
2. Create an **M0 free cluster**
3. **Database Access** → add a user (remember the password)
4. **Network Access** → "Allow access from anywhere" (`0.0.0.0/0`) — required because Vercel IPs are dynamic
5. **Connect** → "Drivers" → copy the connection string. Replace `<password>` with the user password and add a database name, e.g. `…/logistics?retryWrites=…`

### 2. GitHub

```bash
git init
git add .
git commit -m "init"
gh repo create logistics-app --public --source=. --push   # or push via web UI
```

### 3. Vercel

1. Go to https://vercel.com/new and import the repo
2. Set environment variable: `MONGODB_URI = <your connection string>`
3. Deploy

Vercel gives you a URL like `https://logistics-app.vercel.app`. Done.

---

## How the QR works

The QR contains a plain string. That's the SKU. Nothing else.

```
DEMO-001
```

Generate codes for free at any QR generator. The scanner accepts:
- Custom QR codes you print
- Existing retail barcodes (EAN-13, UPC-A, Code 128)

SKUs are normalized to uppercase server-side.

---

## API

All routes accept/return JSON. Money is integer cents.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/scan` | `{ sku, mode: "IN"\|"OUT", qty?, price? }` — the workhorse |
| `POST` | `/api/products` | Create after first-scan onboarding |
| `GET`  | `/api/products?search=&lowStock=` | List |
| `GET`  | `/api/products/:id` | Detail + last 50 txns |
| `PATCH`| `/api/products/:id` | Update name / price / threshold |
| `DELETE`| `/api/products/:id` | Remove product (txn history is kept) |
| `GET`  | `/api/dashboard?period=today\|week\|month` | Aggregated stats |

`/api/scan` behaviour:

| Mode | Product state | Result |
|---|---|---|
| IN  | exists | increment stock, update price if provided, log IN txn → 200 |
| IN  | missing | 404 `{ found: false, sku }` — UI redirects to onboarding form |
| OUT | exists, stockQty > 0 | decrement stock, log OUT txn → 200 |
| OUT | exists, stockQty = 0 | 409 out of stock |
| OUT | missing | 422 scan in first |

---

## Data model

**`products`** — `(shopId, sku)` unique.

```
shopId, sku, name, price (cents), stockQty, lowStockThreshold, createdAt, updatedAt
```

**`transactions`** — append-only ledger.

```
shopId, productId, sku, productName, type IN|OUT, qty, unitPrice (cents), total (cents), at
```

Two collections by design: dashboard analytics never block scan writes, and stock can be rebuilt from the txn log if anything goes sideways.

---

## What's intentionally simple

- **Single-tenant.** `shopId` is the constant `"demo-shop"` in `app/lib/shop.ts`. To go multi-tenant, replace `getShopId()` with auth (e.g. Clerk's `userId`).
- **No auto-submit on the scanner.** Every scan does one fetch, with a 1.2 s lock to prevent double-fires.
- **No login.** The app is a single URL. Add auth before pointing real customers at it.

---

## Dev notes

- **Mongoose connection caching** for serverless is in `app/lib/db.ts` — don't remove the `global.mongoose` cache or Vercel will exhaust your Atlas connection pool inside 5 minutes.
- **Indexes** are declared in the schema and built on first connection. Watch the Atlas indexes tab to confirm they're in place before going live.
- **Money** stored as integer cents. Never refactor to floats. `parsePriceToCents()` and `formatPrice()` in `app/lib/format.ts` do the conversion.
- **html5-qrcode** initializes once on `/scan` mount and stops on unmount. The `SCAN_LOCK_MS = 1200` constant in `Scanner.tsx` controls the rapid-fire cadence.
