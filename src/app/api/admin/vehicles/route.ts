import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function requireAdmin() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) return null;
  return session;
}

const vehicleSelect = {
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
  images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { id: true, url: true } },
};

export async function GET(req: NextRequest) {
  try {
    if (!(await requireAdmin())) {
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
        select: vehicleSelect,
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
    console.error("Admin vehicles GET", e);
    return NextResponse.json({ error: "Failed to load vehicles", vehicles: [] }, { status: 500 });
  }
}

const createSchema = z.object({
  category: z.enum(["CAR", "BIKE", "BUS", "TRUCK", "JET", "HELICOPTER", "OTHER"]).default("CAR"),
  make: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(1980).max(2035),
  price: z.number().positive(),
  condition: z.enum(["NEW", "USED", "CERTIFIED"]).default("USED"),
  mileage: z.number().int().optional().nullable(),
  location: z.string().min(2),
  description: z.string().optional().nullable(),
  status: z.enum(["AVAILABLE", "RESERVED", "SOLD", "MAINTENANCE"]).default("AVAILABLE"),
  forSale: z.boolean().default(true),
  forRent: z.boolean().default(false),
  rentPerDay: z.number().optional().nullable(),
  rentPerHour: z.number().optional().nullable(),
  deposit: z.number().optional().nullable(),
  seats: z.number().int().optional().nullable(),
  transmission: z.string().optional().nullable(),
  fuelType: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const data = createSchema.parse(await req.json());
    const vehicle = await prisma.vehicle.create({
      data: {
        category: data.category,
        make: data.make,
        model: data.model,
        year: data.year,
        price: data.price,
        condition: data.condition,
        mileage: data.mileage ?? undefined,
        location: data.location,
        description: data.description ?? undefined,
        status: data.status,
        forSale: data.forSale,
        forRent: data.forRent,
        rentPerDay: data.rentPerDay ?? undefined,
        rentPerHour: data.rentPerHour ?? undefined,
        deposit: data.deposit ?? undefined,
        seats: data.seats ?? undefined,
        transmission: data.transmission ?? undefined,
        fuelType: data.fuelType ?? undefined,
        color: data.color ?? undefined,
        images: data.imageUrl
          ? { create: { url: data.imageUrl, alt: `${data.make} ${data.model}`, sortOrder: 0 } }
          : undefined,
      },
      select: vehicleSelect,
    });
    return NextResponse.json(
      {
        vehicle: {
          ...vehicle,
          price: Number(vehicle.price),
          rentPerDay: vehicle.rentPerDay != null ? Number(vehicle.rentPerDay) : null,
          rentPerHour: vehicle.rentPerHour != null ? Number(vehicle.rentPerHour) : null,
          deposit: vehicle.deposit != null ? Number(vehicle.deposit) : null,
        },
      },
      { status: 201 }
    );
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message || "Invalid input" }, { status: 400 });
    }
    console.error("Admin vehicles POST", e);
    return NextResponse.json({ error: "Could not create vehicle" }, { status: 500 });
  }
}
