import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const users = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
      wallet: { select: { balance: true } },
    },
  });
  return NextResponse.json({
    customers: users.map((u) => ({
      ...u,
      walletBalance: u.wallet ? Number(u.wallet.balance) : 0,
    })),
  });
}
