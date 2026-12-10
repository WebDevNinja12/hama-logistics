import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getPaymentProvider } from "@/lib/payments";

const schema = z.object({
  amountNgn: z.number().positive(),
  description: z.string().min(1),
  saleOrderId: z.string().optional(),
  rentalBookingId: z.string().optional(),
  flightBookingId: z.string().optional(),
  transportTicketId: z.string().optional(),
  shipmentId: z.string().optional(),
  walletTopUp: z.boolean().optional(),
  installmentId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const body = schema.parse(await req.json());
    const provider = getPaymentProvider();
    const result = await provider.initialize({
      userId: session.sub,
      amountNgn: body.amountNgn,
      description: body.description,
      saleOrderId: body.saleOrderId,
      rentalBookingId: body.rentalBookingId,
      flightBookingId: body.flightBookingId,
      transportTicketId: body.transportTicketId,
      shipmentId: body.shipmentId,
      walletTopUp: body.walletTopUp,
      installmentId: body.installmentId,
    });
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message || "Invalid input" }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not start payment" }, { status: 500 });
  }
}
