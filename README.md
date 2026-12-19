# SHOPIFYA

Full-stack e-commerce demo: React + Tailwind storefront, Node/Express API, MongoDB, JWT auth, Razorpay (test mode).

## Quick start
```
# 1. API
cd server
cp .env.example .env        # set MONGO_URI and a long random JWT_SECRET (Razorpay test keys optional)
npm install
npm run seed                # 40 products, categories, 2 coupons, admin user
#   npm run seed:demo       # same, plus 8 demo customers and 80 orders so the admin charts have data
npm run dev                 # http://localhost:5000/api/health

# 2. Storefront + admin (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```
Admin login: `admin@shopifya.test` / `Admin@12345` (override with `ADMIN_PASSWORD` when seeding). Open `/admin` or use the account menu.
Seeding wipes existing data. Demo customers use `customerN@demo.test` / `Demo@12345`.

## Payments
Add Razorpay **test** keys to `server/.env`. Orders are marked paid only after the server verifies Razorpay's signature.
Without keys, UPI/card/net banking show a clear error and Cash on Delivery still works.
Refunds are not automated: cancel a paid order, then refund it from the Razorpay dashboard.

## Tests
With the API running on a freshly seeded database: `cd server && npm test` (20 end-to-end checks: auth, filters, cart, coupons,
orders, overselling, cancel/stock, permissions, admin CRUD, status flow, unpaid-order cleanup).

## Behaviour worth knowing
- Online orders hold stock; if unpaid after 30 minutes they are cancelled automatically (checked every 5 minutes) and stock is released.
- Prices, coupons, delivery fee (free from ₹999, else ₹49) and stock are always calculated on the server.
- Password reset emails are not wired up: in development the link prints in the server console.
- Product images are placeholders from picsum.photos. Replace before launch.

## Before going live
HTTPS and a real domain; set `CLIENT_URL` and a strong `JWT_SECRET`; change the admin password; add an email provider
(password reset, order confirmations); host images on your own storage/CDN; Razorpay live keys only after KYC; add backups and monitoring.
