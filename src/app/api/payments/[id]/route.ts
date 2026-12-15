import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

type Ctx = { params: { id: string } };

/** Lookup payment by cuid id or reference. Public for SUCCESS receipts; otherwise owner only. */
export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const id = ctx.params.id;
    const payment = await prisma.payment.findFirst({
      where: {
        OR: [{ id }, { reference: id }],
      },
    });
    if (!payment) {
      return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
    }

    if (payment.status !== "SUCCESS") {
      const session = await getSession();
      if (!session || session.sub !== payment.userId) {
        return NextResponse.json({ error: "Login required" }, { status: 401 });
      }
    }

    return NextResponse.json({
      payment: {
        id: payment.id,
        reference: payment.reference,
        amount: Number(payment.amount),
        method: payment.method,
        status: payment.status,
        description: payment.description,
        proofUrl: payment.proofUrl,
        rejectionReason: payment.rejectionReason,
        receiptUrl: payment.receiptUrl,
        qrCode: payment.qrCode,
        createdAt: payment.createdAt,
      },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not load payment" }, { status: 500 });
  }
}
