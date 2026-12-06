/** Rental pricing helpers */

export function rentalDays(pickupAt: Date, dropoffAt: Date): number {
  const ms = dropoffAt.getTime() - pickupAt.getTime();
  const days = Math.ceil(ms / (24 * 60 * 60 * 1000));
  return Math.max(1, days);
}

export function calculateRentalTotal(opts: {
  rentPerDay: number;
  days: number;
  withDriver?: boolean;
  extras?: Record<string, unknown>;
}) {
  const base = opts.rentPerDay * opts.days;
  const driver = opts.withDriver ? opts.rentPerDay * 0.35 * opts.days : 0;
  let extrasTotal = 0;
  if (opts.extras && typeof opts.extras === "object") {
    for (const v of Object.values(opts.extras)) {
      if (typeof v === "number") extrasTotal += v;
    }
  }
  return { base, driver, extrasTotal, total: base + driver + extrasTotal };
}
