import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { searchFlights } from "@/lib/flights";

const schema = z.object({
  origin: z.string().min(2),
  destination: z.string().min(2),
  departDate: z.string().min(8),
  returnDate: z.string().optional(),
  adults: z.coerce.number().int().min(1).max(9).optional(),
  cabinClass: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"]).optional(),
});

/** Public flight search (mock offers until Amadeus/Duffel keys are set). */
export async function GET(req: NextRequest) {
  try {
    const sp = Object.fromEntries(req.nextUrl.searchParams.entries());
    const params = schema.parse(sp);
    if (params.origin.toUpperCase() === params.destination.toUpperCase()) {
      return NextResponse.json(
        { error: "Origin and destination must differ" },
        { status: 400 }
      );
    }
    const offers = await searchFlights(params);
    return NextResponse.json({ offers, count: offers.length });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
