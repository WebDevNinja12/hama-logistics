import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

/** Public: bikes available at a station (or all). */
export async function GET(req: NextRequest) {
  const stationId = req.nextUrl.searchParams.get("stationId") || undefined;
  const code = req.nextUrl.searchParams.get("code") || undefined;
  const qrCode = req.nextUrl.searchParams.get("qrCode") || undefined;

  const bikes = await prisma.eBike.findMany({
    where: {
      isActive: true,
      isFaulty: false,
      battery: { gte: 15 },
      ...(stationId ? { stationId } : {}),
      ...(code ? { code } : {}),
      ...(qrCode ? { qrCode } : {}),
      rides: { none: { status: "ACTIVE" } },
    },
    include: { station: true },
    take: 50,
  });

  return NextResponse.json({
    bikes: bikes.map((b) => ({
      id: b.id,
      code: b.code,
      battery: b.battery,
      qrCode: b.qrCode,
      station: b.station
        ? { id: b.station.id, name: b.station.name, address: b.station.address }
        : null,
    })),
  });
}
