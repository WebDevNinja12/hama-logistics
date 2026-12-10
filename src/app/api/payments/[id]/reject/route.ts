import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

const schema = z.object({ reason: z.string().min(3) });

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = schema.parse(await req.json());
    const payment = await prisma.payment.findUnique({ where: { id: params.id } });
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }
    if (payment.status !== "AWAITING_PROOF") {
      return NextResponse.json({ error: "Payment is not awaiting confirmation" }, { status: 400 });
    }

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "FAILED",
        rejectionReason: body.reason,
      },
    });

    await prisma.notification.create({
      data: {
        userId: payment.userId,
        channel: "in_app",
        title: "Payment rejected",
        body: `Payment ${payment.reference} was rejected: ${body.reason}. You can re-upload proof.`,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Rejection failed" }, { status: 500 });
  }
}
