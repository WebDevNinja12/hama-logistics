import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const sp = req.nextUrl.searchParams;
    const take = Math.min(Number(sp.get("limit")) || 50, 100);
    const skip = Number(sp.get("skip")) || 0;
    const status = sp.get("status") || undefined;

    const where = status ? { status: status as never } : {};

    const [vehicles, total] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        take,
        skip,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          category: true,
          make: true,
          model: true,
          year: true,
          price: true,
          status: true,
          location: true,
          forSale: true,
          forRent: true,
          createdAt: true,
          images: { orderBy: { sortOrder: "asc" }, take: 1, select: { id: true, url: true } },
        },
      }),
      prisma.vehicle.count({ where }),
    ]);

    return NextResponse.json({
      total,
      vehicles: vehicles.map((v) => ({ ...v, price: Number(v.price) })),
    });
  } catch (e) {
    console.error("Admin vehicles error:", e);
    return NextResponse.json({ error: "Failed to load vehicles", vehicles: [] }, { status: 500 });
  }
}
