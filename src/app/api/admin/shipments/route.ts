import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || undefined;
    const take = Math.min(Number(searchParams.get("limit")) || 50, 100);
    const skip = Number(searchParams.get("skip")) || 0;

    const where = status ? { status: status as any } : {};

    const [shipments, total] = await Promise.all([
      prisma.shipment.findMany({
        where,
        take,
        skip,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
        },
      }),
      prisma.shipment.count({ where }),
    ]);

    return NextResponse.json({ shipments, total });
  } catch (err) {
    console.error("Admin shipments error:", err);
    return NextResponse.json({ error: "Failed to load shipments" }, { status: 500 });
  }
}
