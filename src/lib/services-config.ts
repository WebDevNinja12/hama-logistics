export type ServiceKey =
  | "vehicles"
  | "rentals"
  | "flights"
  | "tickets"
  | "rides"
  | "shipments";

export type ServicesConfig = Record<ServiceKey, boolean>;

export const DEFAULT_SERVICES: ServicesConfig = {
  vehicles: true,
  rentals: true,
  flights: true,
  tickets: true,
  rides: true,
  shipments: true,
};

export const SERVICE_META: { key: ServiceKey; label: string; href: string }[] = [
  { key: "vehicles", label: "Vehicle sales", href: "/vehicles" },
  { key: "rentals", label: "Car rental", href: "/rentals" },
  { key: "flights", label: "Flight booking", href: "/flights" },
  { key: "tickets", label: "Train / bus / car tickets", href: "/tickets" },
  { key: "rides", label: "E-bike rides", href: "/rides" },
  { key: "shipments", label: "Goods shipment", href: "/track" },
];
