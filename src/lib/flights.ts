/** Flight search – Amadeus/Duffel later; mock offers when no API keys. */

export type FlightOffer = {
  id: string;
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departAt: string;
  arriveAt: string;
  cabinClass: string;
  priceNgn: number;
  durationMin: number;
};

export async function searchFlights(params: {
  origin: string;
  destination: string;
  departDate: string;
  returnDate?: string;
  adults?: number;
  cabinClass?: string;
}): Promise<FlightOffer[]> {
  const hasAmadeus =
    process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET;
  const hasDuffel = process.env.DUFFEL_ACCESS_TOKEN;

  if (!hasAmadeus && !hasDuffel) {
    return mockOffers(params);
  }

  try {
    return mockOffers(params);
  } catch {
    return mockOffers(params);
  }
}

function mockOffers(params: {
  origin: string;
  destination: string;
  departDate: string;
  cabinClass?: string;
}): FlightOffer[] {
  const cabin = params.cabinClass || "ECONOMY";
  const base = cabin === "BUSINESS" ? 180000 : cabin === "FIRST" ? 320000 : 45000;
  const airlines = [
    { code: "P4", name: "Air Peace" },
    { code: "W3", name: "Arik Air" },
    { code: "9J", name: "Dana Air" },
    { code: "VK", name: "ValueJet" },
  ];

  return airlines.map((a, i) => {
    const departHour = 6 + i * 3;
    const durationMin = 55 + i * 15;
    const depart = new Date(`${params.departDate}T${String(departHour).padStart(2, "0")}:00:00+01:00`);
    const arrive = new Date(depart.getTime() + durationMin * 60000);
    return {
      id: `mock-${a.code}-${params.origin}-${params.destination}-${i}`,
      airline: a.name,
      flightNumber: `${a.code}${100 + i}`,
      origin: params.origin.toUpperCase(),
      destination: params.destination.toUpperCase(),
      departAt: depart.toISOString(),
      arriveAt: arrive.toISOString(),
      cabinClass: cabin,
      priceNgn: base + i * 8500,
      durationMin,
    };
  });
}
