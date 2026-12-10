import type { DeliverySpeed } from "@prisma/client";

/** Rough NGN estimate from weight and speed. */
export function estimateShipmentPrice(opts: {
  weightKg: number;
  speed?: DeliverySpeed | string;
  distanceKm?: number;
  insured?: boolean;
}): number {
  const w = Math.max(1, opts.weightKg);
  const speed = String(opts.speed || "STANDARD").toUpperCase();
  let perKg = 800;
  if (speed === "EXPRESS") perKg = 1400;
  if (speed === "SAME_DAY") perKg = 2200;
  let total = 2500 + w * perKg;
  if (opts.distanceKm && opts.distanceKm > 0) {
    total += Math.round(opts.distanceKm * 15);
  }
  if (opts.insured) total += Math.round(total * 0.05);
  return Math.round(total);
}
