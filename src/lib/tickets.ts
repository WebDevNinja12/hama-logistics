/** Transport tickets – routes, schedules, seat holds. */

export type TicketMode = "train" | "bus" | "car";

export function isTicketMode(v: string): v is TicketMode {
  return v === "train" || v === "bus" || v === "car";
}

/** Nigerian city pairs used when seeding demo schedules. */
export const DEMO_ROUTES: Array<{
  origin: string;
  destination: string;
  mode: TicketMode;
  distanceKm: number;
  durationMin: number;
  basePrice: number;
}> = [
  { origin: "Lagos", destination: "Ibadan", mode: "bus", distanceKm: 128, durationMin: 150, basePrice: 4500 },
  { origin: "Lagos", destination: "Abuja", mode: "bus", distanceKm: 750, durationMin: 600, basePrice: 18000 },
  { origin: "Abuja", destination: "Kaduna", mode: "train", distanceKm: 200, durationMin: 180, basePrice: 6500 },
  { origin: "Lagos", destination: "Benin", mode: "bus", distanceKm: 320, durationMin: 300, basePrice: 9000 },
  { origin: "Port Harcourt", destination: "Enugu", mode: "bus", distanceKm: 220, durationMin: 210, basePrice: 7000 },
];
