import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

/** Public schedules for a route (or all upcoming). */
export async function GET(req: NextRequest) {
  const routeId = req.nextUrl.searchParams.get("routeId") || undefined;
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");

  const departFrom = from ? new Date(from) : new Date();
  const departTo = to ? new Date(to) : undefined;

  const schedules = await prisma.schedule.findMany({
    where: {
      isActive: true,
      availableSeats: { gt: 0 },
      departAt: {
        gte: departFrom,
        ...(departTo ? { lte: departTo } : {}),
      },
      ...(routeId ? { routeId } : {}),
    },
    orderBy: { departAt: "asc" },
    take: 50,
    include: {
      route: true,
    },
  });

  return NextResponse.json({
    schedules: schedules.map((s) => ({
      id: s.id,
      routeId: s.routeId,
      origin: s.route.origin,
      destination: s.route.destination,
      mode: s.route.mode,
      operator: s.operator,
      departAt: s.departAt,
      arriveAt: s.arriveAt,
      vehicleLabel: s.vehicleLabel,
      totalSeats: s.totalSeats,
      availableSeats: s.availableSeats,
      price: Number(s.price),
    })),
  });
}
