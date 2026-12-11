import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

/** Search vehicles available for rent. */
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const location = sp.get("location")?.trim();
    const pickup = sp.get("pickup");
    const dropoff = sp.get("dropoff");
    const type = sp.get("type");
    const withDriver = sp.get("withDriver");

    const vehicles = await prisma.vehicle.findMany({
      where: {
        forRent: true,
        status: { in: ["AVAILABLE", "RESERVED"] },
        ...(location ? { location: { contains: location } } : {}),
        ...(type ? { category: type as never } : {}),
        rentPerDay: { not: null },
      },
      select: {
        id: true,
        make: true,
        model: true,
        year: true,
        category: true,
        location: true,
        rentPerDay: true,
        rentPerHour: true,
        deposit: true,
        seats: true,
        transmission: true,
        fuelType: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
        rentals:
          pickup && dropoff
            ? {
                where: {
                  status: { in: ["CONFIRMED", "ACTIVE", "PENDING_PAYMENT", "PAID"] },
                  pickupAt: { lt: new Date(dropoff) },
                  dropoffAt: { gt: new Date(pickup) },
                },
                select: { id: true },
              }
            : false,
      },
      orderBy: { rentPerDay: "asc" },
      take: 40,
    });

    const available = vehicles
      .filter((v) => {
        if (pickup && dropoff && Array.isArray(v.rentals) && v.rentals.length > 0) return false;
        return true;
      })
      .map((v) => ({
        id: v.id,
        make: v.make,
        model: v.model,
        year: v.year,
        category: v.category,
        location: v.location,
        rentPerDay: Number(v.rentPerDay),
        rentPerHour: v.rentPerHour ? Number(v.rentPerHour) : null,
        deposit: v.deposit ? Number(v.deposit) : Math.round(Number(v.rentPerDay) * 2),
        seats: v.seats,
        transmission: v.transmission,
        fuelType: v.fuelType,
        image: v.images[0]?.url || null,
        withDriverAvailable: true,
      }));

    return NextResponse.json({ vehicles: available, withDriverHint: withDriver === "true" });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Search failed", vehicles: [] }, { status: 500 });
  }
}
