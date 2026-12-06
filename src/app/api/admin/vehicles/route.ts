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

    const [vehicles, total] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        take,
        skip,
        orderBy: { createdAt: "desc" },
        include: {
          images: {
            orderBy: { sortOrder: "asc" },
            take: 1,
          },
        },
      }),
      prisma.vehicle.count({ where }),
    ]);

    return NextResponse.json({ vehicles, total });
  } catch (err) {
    console.error("Admin vehicles error:", err);
    return NextResponse.json({ error: "Failed to load vehicles" }, { status: 500 });
  }
}
