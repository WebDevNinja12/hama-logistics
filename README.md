# Hama Logistics

Full-stack **mobility & logistics** platform for **Hama Logistics**, a division of **Hama Enterprise Ng** (CAC RC 8827959).

| | |
|--|--|
| **Currency** | Nigerian Naira (₦) |
| **Timezone** | Africa/Lagos |
| **Stack** | Next.js 14 App Router · TypeScript · Tailwind · Prisma · PostgreSQL |
| **Deploy** | **Vercel only** (Route Handlers; no separate Express backend) |
| **Payments** | Bank transfer + proof upload (`PaymentProvider` ready for Paystack later) |
| **Uploads** | Vercel Blob |

## Features

- **Public:** Home, About, Services, Contact, FAQ, Terms, Privacy, Track shipment, browse listings (read-only when logged out)
- **Customer:** Wallet top-up, payments, shipments, rentals, flights, tickets, e-bike rides, wishlist, support tickets, purchases
- **Admin** (`/admin/login`): Pending payments, orders overview, shipments, vehicles, rentals, flights, tickets, e-bikes, customers, wallets, **support tickets**, settings
- **Enterprise portal API:** list users, revoke (deactivate), SSO into logistics with `ADMIN_SERVICE_KEY`

## Auth & security

- HttpOnly `hl_session` cookie
- **`JWT_SECRET` fail-closed in production**
- Customer sessions: `JWT_EXPIRES_IN` (default 7d); **admin panel: `ADMIN_JWT_EXPIRES_IN` (default 8h)**
- Login **rate limit + lockout** after repeated failures
- Middleware protects `/dashboard/*` and `/admin/*` (except `/admin/login`)

### Seed accounts

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@hamalogistics.ng | Admin@123 |
| Customer | customer@example.com | Password@123 |

## Enterprise portal integration

Set `ADMIN_SERVICE_KEY`. Send header:

```http
x-admin-service-key: <ADMIN_SERVICE_KEY>
```

or `Authorization: Bearer <ADMIN_SERVICE_KEY>`.

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/admin/enterprise/users` | List users (`q`, `role`, `limit`) |
| `POST` | `/api/admin/enterprise/users/:id/revoke` | Deactivate user |
| `POST` | `/api/admin/enterprise/sso` | `{ "userId" }` → session cookie + `{ redirect }` |

## Payments

Bank transfer → proof upload → admin approve/reject → receipt. Wallet top-up validates ₦100–₦5,000,000 and supports optional `idempotencyKey`.

## Setup

```bash
npm install && cp .env.example .env
npm run db:generate && npm run db:push && npm run db:seed
npm run dev
```

## Deploy (Vercel)

Required env: `DATABASE_URL`, `JWT_SECRET`. Recommended: `BLOB_READ_WRITE_TOKEN`, `CRON_SECRET`, `ADMIN_SERVICE_KEY`, `ADMIN_JWT_EXPIRES_IN`.

## License

Proprietary — Hama Enterprise Ng / Hama Info Tech.
