# Logistics reliability notes

## Observed
- JWT already fail-closed in production (`getJwtSecret`).
- Service key timing-safe compare present.
- Prisma was **not** cached in production (same serverless connection risk as store).
- No `/api/health` endpoint.

## Changes
1. Prisma singleton always on `globalThis` + optional `connection_limit=1` on URL.
2. `GET /api/health` and `?db=1` for monitors.
3. `apiError` + `fetchWithTimeout` helpers for route adoption.
4. App Router `error.tsx` / `not-found.tsx`.

## Env
- `JWT_SECRET` (16+), pooled `DATABASE_URL`, `ADMIN_SERVICE_KEY`, `BLOB_READ_WRITE_TOKEN`

## Verify
```bash
curl -sS "$APP/api/health"
curl -sS "$APP/api/health?db=1"
```

## Remaining risks
- Flight/ticket providers (Amadeus/Duffel) need `fetchWithTimeout` on every call.
- jspdf/QR on request path can spike CPU — keep pagination and avoid bulk PDF in one request.
- Next 14.2.x may need security patch upgrade separately from this pass.
