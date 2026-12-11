import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }

    let wallet = await prisma.wallet.findUnique({
      where: { userId: session.sub },
      include: {
        transactions: { orderBy: { createdAt: "desc" }, take: 50 },
      },
    });

    if (!wallet) {
      wallet = await prisma.wallet.create({
        data: { userId: session.sub, balance: 0, currency: "NGN" },
        include: { transactions: true },
      });
    }

    return NextResponse.json({
      wallet: {
        id: wallet.id,
        balance: Number(wallet.balance),
        currency: wallet.currency,
        transactions: wallet.transactions.map((t) => ({
          id: t.id,
          type: t.type,
          amount: Number(t.amount),
          description: t.description,
          reference: t.reference,
          createdAt: t.createdAt,
        })),
      },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not load wallet" }, { status: 500 });
  }
}
