import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

function requireAdmin(session: { role: string } | null) {
  return session && ["ADMIN", "SUPER_ADMIN"].includes(session.role);
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!requireAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const q = req.nextUrl.searchParams.get("q")?.trim();
    const wallets = await prisma.wallet.findMany({
      take: 40,
      orderBy: { updatedAt: "desc" },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } } },
      ...(q
        ? {
            where: {
              user: {
                OR: [
                  { email: { contains: q } },
                  { phone: { contains: q } },
                  { firstName: { contains: q } },
                  { lastName: { contains: q } },
                ],
              },
            },
          }
        : {}),
    });
    return NextResponse.json({
      wallets: wallets.map((w) => ({
        id: w.id,
        userId: w.userId,
        balance: Number(w.balance),
        user: w.user,
      })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed", wallets: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!requireAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = z.object({
      userId: z.string(),
      amount: z.number().positive(),
      type: z.enum(["credit", "debit"]),
      reason: z.string().min(3),
    }).parse(await req.json());
    const wallet = await prisma.wallet.findUnique({ where: { userId: body.userId } });
    if (!wallet) return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    if (body.type === "debit" && Number(wallet.balance) < body.amount) {
      return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });
    }
    await prisma.$transaction(async (tx) => {
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: body.type === "credit" ? { increment: body.amount } : { decrement: body.amount } },
      });
      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: body.type,
          amount: body.amount,
          description: `Admin ${body.type}: ${body.reason}`,
          reference: `ADM-${Date.now()}`,
        },
      });
      await tx.notification.create({
        data: {
          userId: body.userId,
          channel: "in_app",
          title: body.type === "credit" ? "Wallet credited" : "Wallet debited",
          body: `${body.type === "credit" ? "+" : "-"}${body.amount.toLocaleString("en-NG")} NGN — ${body.reason}`,
        },
      });
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Adjust failed" }, { status: 500 });
  }
}
