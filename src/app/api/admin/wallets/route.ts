import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const wallets = await prisma.wallet.findMany({
    orderBy: { updatedAt: "desc" },
    take: 50,
    include: {
      user: { select: { id: true, firstName: true, lastName: true, email: true } },
      transactions: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
  return NextResponse.json({
    wallets: wallets.map((w) => ({
      ...w,
      balance: Number(w.balance),
      transactions: w.transactions.map((t) => ({ ...t, amount: Number(t.amount) })),
    })),
  });
}

const schema = z.object({
  userId: z.string(),
  amount: z.number().positive(),
  type: z.enum(["credit", "debit"]),
  reason: z.string().min(3),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const data = schema.parse(await req.json());
    let wallet = await prisma.wallet.findUnique({ where: { userId: data.userId } });
    if (!wallet) {
      wallet = await prisma.wallet.create({ data: { userId: data.userId, balance: 0 } });
    }
    if (data.type === "debit" && Number(wallet.balance) < data.amount) {
      return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });
    }
    const updated = await prisma.$transaction(async (tx) => {
      const w = await tx.wallet.update({
        where: { id: wallet!.id },
        data: {
          balance: data.type === "credit" ? { increment: data.amount } : { decrement: data.amount },
        },
      });
      await tx.walletTransaction.create({
        data: {
          walletId: w.id,
          type: data.type,
          amount: data.amount,
          description: `Admin adjust: ${data.reason}`,
          reference: `ADJ-${Date.now()}`,
        },
      });
      return w;
    });
    return NextResponse.json({ wallet: { ...updated, balance: Number(updated.balance) } });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Adjust failed" }, { status: 500 });
  }
}
