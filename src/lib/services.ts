import prisma from "@/lib/prisma";

export const SERVICE_KEYS = [
  "vehicles",
  "rentals",
  "flights",
  "tickets",
  "rides",
  "shipments",
] as const;

export type ServiceKey = (typeof SERVICE_KEYS)[number];

export type ServiceFlags = Record<ServiceKey, boolean>;

export const DEFAULT_SERVICES: ServiceFlags = {
  vehicles: true,
  rentals: true,
  flights: true,
  tickets: true,
  rides: true,
  shipments: true,
};

export const SERVICE_LABELS: Record<ServiceKey, string> = {
  vehicles: "Vehicle & aircraft sales",
  rentals: "Car rental",
  flights: "Flight booking",
  tickets: "Train, bus & car tickets",
  rides: "E-bike rides",
  shipments: "Goods shipment",
};

export async function getServiceFlags(): Promise<ServiceFlags> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: "services_enabled" } });
    if (row?.value && typeof row.value === "object") {
      const v = row.value as Record<string, unknown>;
      return {
        vehicles: v.vehicles !== false,
        rentals: v.rentals !== false,
        flights: v.flights !== false,
        tickets: v.tickets !== false,
        rides: v.rides !== false,
        shipments: v.shipments !== false,
      };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_SERVICES };
}
