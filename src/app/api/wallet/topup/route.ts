import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getPaymentProvider } from "@/lib/payments";

const schema = z.object({
  amountNgn: z.number().min(100, "Minimum top-up is ₦100"),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const { amountNgn } = schema.parse(await req.json());
    const provider = getPaymentProvider();
    const result = await provider.initialize({
      userId: session.sub,
      amountNgn,
      description: `Wallet top-up ₦${amountNgn.toLocaleString("en-NG")}`,
      walletTopUp: true,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Top-up failed" }, { status: 500 });
  }
}
