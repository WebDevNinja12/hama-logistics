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
      ...(status ? { status } : {}),
      ...(category ? { category } : {}),
      ...(condition ? { condition } : {}),
      ...(location ? { location: { contains: location, mode: "insensitive" } } : {}),
      ...(q
        ? {
            OR: [
              { make: { contains: q, mode: "insensitive" } },
              { model: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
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

    const [vehicles, total] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        orderBy,
        take,
        include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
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
    console.error(e);
    return NextResponse.json({ error: "Could not load vehicles", vehicles: [], total: 0 }, { status: 500 });
  }
}
