import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { estimateShipmentPrice } from "@/lib/shipment";

const schema = z.object({
  weightKg: z.number().positive(),
  speed: z.enum(["SAME_DAY", "EXPRESS", "STANDARD"]).default("STANDARD"),
  distanceKm: z.number().optional(),
  insured: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    const amountNgn = estimateShipmentPrice(body);
    return NextResponse.json({ amountNgn, currency: "NGN" });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Quote failed" }, { status: 500 });
  }
}
