import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getPaymentProvider } from "@/lib/payments";
import prisma from "@/lib/prisma";

const schema = z.object({
  amountNgn: z
    .number()
    .finite()
    .min(100, "Minimum top-up is ₦100")
    .max(5_000_000, "Maximum top-up is ₦5,000,000"),
  idempotencyKey: z.string().min(8).max(64).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const body = schema.parse(await req.json());

    if (body.idempotencyKey) {
      const existing = await prisma.payment.findFirst({
        where: {
          userId: session.sub,
          meta: { path: ["idempotencyKey"], equals: body.idempotencyKey },
        },
      });
      if (existing) {
        return NextResponse.json(
          {
            paymentId: existing.id,
            reference: existing.reference,
            amount: Number(existing.amount),
            status: existing.status,
            idempotent: true,
          },
          { status: 200 }
        );
      }
    }

    const provider = getPaymentProvider();
    const result = await provider.initialize({
      userId: session.sub,
      amountNgn: body.amountNgn,
      description: `Wallet top-up ₦${body.amountNgn.toLocaleString("en-NG")}`,
      walletTopUp: true,
      idempotencyKey: body.idempotencyKey,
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
