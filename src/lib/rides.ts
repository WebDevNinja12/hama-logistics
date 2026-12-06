/** E-bike pricing helpers (wallet-settled rides). */

export function rideRatePerMinuteNgn(): number {
  const n = Number(process.env.EBIKE_RATE_PER_MIN);
  return Number.isFinite(n) && n > 0 ? n : 50; // ₦50 / min default
}

export function rideUnlockFeeNgn(): number {
  const n = Number(process.env.EBIKE_UNLOCK_FEE);
  return Number.isFinite(n) && n >= 0 ? n : 100;
}

export function calculateRideAmount(durationMin: number): number {
  const mins = Math.max(1, Math.ceil(durationMin));
  return rideUnlockFeeNgn() + mins * rideRatePerMinuteNgn();
}
