import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const payments = await prisma.payment.findMany({
      where: { userId: session.sub },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({
      payments: payments.map((p) => ({
        id: p.id,
        reference: p.reference,
        amount: Number(p.amount),
        method: p.method,
        status: p.status,
        description: p.description,
        proofUrl: p.proofUrl,
        rejectionReason: p.rejectionReason,
        receiptUrl: p.receiptUrl,
        qrCode: p.qrCode,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not load payments", payments: [] }, { status: 500 });
  }
}
