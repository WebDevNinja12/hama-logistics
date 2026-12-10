/** Public service modules that admin can enable/disable. */
export const SERVICE_MODULES = [
  { id: "vehicles", label: "Vehicle sales", href: "/vehicles", description: "Cars, bikes, jets for sale" },
  { id: "rentals", label: "Car rental", href: "/rentals", description: "Daily or hourly hire" },
  { id: "flights", label: "Flights", href: "/flights", description: "Flight requests and e-tickets" },
  { id: "tickets", label: "Transport tickets", href: "/tickets", description: "Train, bus and intercity seats" },
  { id: "rides", label: "E-bike rides", href: "/rides", description: "Station unlock and wallet pay" },
  { id: "shipments", label: "Goods shipment", href: "/track", description: "Quote, book and track cargo" },
] as const;

export type ServiceId = (typeof SERVICE_MODULES)[number]["id"];

export type EnabledServices = Record<ServiceId, boolean>;

export const DEFAULT_ENABLED_SERVICES: EnabledServices = {
  vehicles: true,
  rentals: true,
  flights: true,
  tickets: true,
  rides: true,
  shipments: true,
};

export function normalizeEnabledServices(raw: unknown): EnabledServices {
  const base = { ...DEFAULT_ENABLED_SERVICES };
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;
  for (const m of SERVICE_MODULES) {
    if (typeof obj[m.id] === "boolean") base[m.id] = obj[m.id] as boolean;
  }
  return base;
}
