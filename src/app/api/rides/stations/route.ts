import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

/** Public list of e-bike stations with available bike counts. */
export async function GET() {
  const stations = await prisma.station.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    include: {
      bikes: {
        where: { isActive: true, isFaulty: false },
        select: { id: true, code: true, battery: true, qrCode: true },
      },
    },
  });

  return NextResponse.json({
    stations: stations.map((s) => ({
      id: s.id,
      name: s.name,
      address: s.address,
      lat: s.lat,
      lng: s.lng,
      availableBikes: s.bikes.length,
      bikes: s.bikes.filter((b) => b.battery >= 15),
    })),
  });
}
