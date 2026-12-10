import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { Prisma, VehicleCategory, ListingStatus, VehicleCondition } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const category = sp.get("category") as VehicleCategory | null;
    const status = (sp.get("status") as ListingStatus | null) || "AVAILABLE";
    const condition = sp.get("condition") as VehicleCondition | null;
    const location = sp.get("location")?.trim();
    const q = sp.get("q")?.trim();
    const minPrice = sp.get("minPrice");
    const maxPrice = sp.get("maxPrice");
    const sort = sp.get("sort") || "newest";
    const forSale = sp.get("forSale") !== "false";
    const take = Math.min(Number(sp.get("limit")) || 24, 60);

    const where: Prisma.VehicleWhereInput = {
      forSale,
      status,
      ...(category ? { category } : {}),
      ...(condition ? { condition } : {}),
      ...(location ? { location: { contains: location } } : {}),
      ...(q
        ? {
            OR: [
              { make: { contains: q } },
              { model: { contains: q } },
              { description: { contains: q } },
            ],
          }
        : {}),
    };

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = minPrice;
      if (maxPrice) where.price.lte = maxPrice;
    }

    const orderBy: Prisma.VehicleOrderByWithRelationInput =
      sort === "price_asc"
        ? { price: "asc" }
        : sort === "price_desc"
          ? { price: "desc" }
          : sort === "year_desc"
            ? { year: "desc" }
            : { createdAt: "desc" };

    // Explicit select avoids columns that may not exist yet in production (e.g. featured)
    const [vehicles, total] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        orderBy,
        take,
        select: {
          id: true,
          category: true,
          make: true,
          model: true,
          year: true,
          price: true,
          condition: true,
          mileage: true,
          location: true,
          description: true,
          status: true,
          forSale: true,
          forRent: true,
          rentPerDay: true,
          rentPerHour: true,
          deposit: true,
          seats: true,
          transmission: true,
          fuelType: true,
          color: true,
          createdAt: true,
          images: { orderBy: { sortOrder: "asc" }, take: 1, select: { id: true, url: true, alt: true } },
        },
      }),
      prisma.vehicle.count({ where }),
    ]);

    return NextResponse.json({
      total,
      vehicles: vehicles.map((v) => ({
        ...v,
        price: Number(v.price),
        rentPerDay: v.rentPerDay != null ? Number(v.rentPerDay) : null,
        rentPerHour: v.rentPerHour != null ? Number(v.rentPerHour) : null,
        deposit: v.deposit != null ? Number(v.deposit) : null,
      })),
    });
  } catch (e) {
    console.error("vehicles GET", e);
    const message = e instanceof Error ? e.message : "Could not load vehicles";
    return NextResponse.json({ error: message, vehicles: [], total: 0 }, { status: 500 });
  }
}
