/**
 * Simple in-memory rate limit + lockout (per serverless instance).
 * Good enough for single-region MVP; swap for Redis in multi-instance prod.
 */

type Bucket = { fails: number; lockedUntil: number; windowStart: number; hits: number };

const store = new Map<string, Bucket>();

const WINDOW_MS = 15 * 60 * 1000;
const MAX_HITS = 30;
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

function key(kind: string, id: string) {
  return `${kind}:${id}`;
}

export function checkRateLimit(kind: string, id: string): { ok: boolean; retryAfterSec?: number } {
  const k = key(kind, id);
  const now = Date.now();
  let b = store.get(k);
  if (!b || now - b.windowStart > WINDOW_MS) {
    b = { fails: 0, lockedUntil: 0, windowStart: now, hits: 0 };
    store.set(k, b);
  }
  if (b.lockedUntil > now) {
    return { ok: false, retryAfterSec: Math.ceil((b.lockedUntil - now) / 1000) };
  }
  b.hits += 1;
  if (b.hits > MAX_HITS) {
    b.lockedUntil = now + LOCK_MS;
    return { ok: false, retryAfterSec: Math.ceil(LOCK_MS / 1000) };
  }
  return { ok: true };
}

export function recordAuthFailure(kind: string, id: string): { locked: boolean; retryAfterSec?: number } {
  const k = key(kind, id);
  const now = Date.now();
  let b = store.get(k);
  if (!b || now - b.windowStart > WINDOW_MS) {
    b = { fails: 0, lockedUntil: 0, windowStart: now, hits: 0 };
  }
  b.fails += 1;
  if (b.fails >= MAX_FAILS) {
    b.lockedUntil = now + LOCK_MS;
    store.set(k, b);
    return { locked: true, retryAfterSec: Math.ceil(LOCK_MS / 1000) };
  }
  store.set(k, b);
  return { locked: false };
}

export function clearAuthFailures(kind: string, id: string) {
  store.delete(key(kind, id));
}
