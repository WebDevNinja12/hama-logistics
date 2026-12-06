import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

/** Public list of active transport routes (bus / train / car). */
export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("mode") || undefined;
  const origin = req.nextUrl.searchParams.get("origin") || undefined;
  const destination = req.nextUrl.searchParams.get("destination") || undefined;

  const routes = await prisma.route.findMany({
    where: {
      isActive: true,
      ...(mode ? { mode } : {}),
      ...(origin ? { origin: { contains: origin, mode: "insensitive" } } : {}),
      ...(destination
        ? { destination: { contains: destination, mode: "insensitive" } }
        : {}),
    },
    orderBy: [{ origin: "asc" }, { destination: "asc" }],
    include: {
      schedules: {
        where: { isActive: true, departAt: { gte: new Date() } },
        orderBy: { departAt: "asc" },
        take: 3,
      },
    },
  });

  return NextResponse.json({
    routes: routes.map((r) => ({
      id: r.id,
      origin: r.origin,
      destination: r.destination,
      mode: r.mode,
      distanceKm: r.distanceKm,
      durationMin: r.durationMin,
      upcomingSchedules: r.schedules.map((s) => ({
        id: s.id,
        operator: s.operator,
        departAt: s.departAt,
        arriveAt: s.arriveAt,
        availableSeats: s.availableSeats,
        price: Number(s.price),
      })),
    })),
  });
}
