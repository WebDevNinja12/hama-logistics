import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const tickets = await prisma.supportTicket.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });
    return NextResponse.json({ tickets });
  } catch (e) {
    console.error(e);
    // Fallback without include if relation name differs
    try {
      const tickets = await prisma.supportTicket.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      return NextResponse.json({ tickets });
    } catch (e2) {
      return NextResponse.json(
        { error: e2 instanceof Error ? e2.message : "Failed to load tickets" },
        { status: 500 }
      );
    }
  }
}
