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
  status: true,
  condition: true,
  location: true,
  description: true,
  forSale: true,
  forRent: true,
  rentPerDay: true,
  rentPerHour: true,
  deposit: true,
  seats: true,
  transmission: true,
  fuelType: true,
  color: true,
  mileage: true,
  createdAt: true,
  images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { id: true, url: true } },
};

export async function GET(req: NextRequest) {
  try {
    if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const sp = req.nextUrl.searchParams;
    const take = Math.min(Number(sp.get("limit")) || 50, 100);
    const status = sp.get("status") || undefined;
    const where = status ? { status: status as never } : {};
    const [vehicles, total] = await Promise.all([
      prisma.vehicle.findMany({ where, take, orderBy: { createdAt: "desc" }, select: vehicleSelect }),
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
    return NextResponse.json({ error: "Failed to load vehicles", vehicles: [] }, { status: 500 });
  }
}

const createSchema = z.object({
  category: z.enum(["CAR", "BIKE", "JET", "BUS", "TRUCK", "HELICOPTER", "OTHER"]).default("CAR"),
  make: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(1980).max(2035),
  price: z.number().positive(),
  condition: z.enum(["NEW", "USED"]).default("USED"),
  location: z.string().min(2),
  description: z.string().optional(),
  status: z.enum(["AVAILABLE", "RESERVED", "SOLD", "MAINTENANCE"]).default("AVAILABLE"),
  forSale: z.boolean().default(true),
  forRent: z.boolean().default(false),
  rentPerDay: z.number().optional(),
  deposit: z.number().optional(),
  seats: z.number().int().optional(),
  transmission: z.string().optional(),
  fuelType: z.string().optional(),
  color: z.string().optional(),
  mileage: z.number().int().optional(),
  imageUrl: z.string().url().optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const data = createSchema.parse(await req.json());
    const vehicle = await prisma.vehicle.create({
      data: {
        category: data.category,
        make: data.make,
        model: data.model,
        year: data.year,
        price: data.price,
        condition: data.condition,
        location: data.location,
        description: data.description,
        status: data.status,
        forSale: data.forSale,
        forRent: data.forRent,
        rentPerDay: data.rentPerDay,
        deposit: data.deposit,
        seats: data.seats,
        transmission: data.transmission,
        fuelType: data.fuelType,
        color: data.color,
        mileage: data.mileage,
        images: data.imageUrl
          ? { create: [{ url: data.imageUrl, alt: `${data.make} ${data.model}`, sortOrder: 0 }] }
          : undefined,
      },
      select: vehicleSelect,
    });
    return NextResponse.json({
      vehicle: {
        ...vehicle,
        price: Number(vehicle.price),
        rentPerDay: vehicle.rentPerDay != null ? Number(vehicle.rentPerDay) : null,
        rentPerHour: vehicle.rentPerHour != null ? Number(vehicle.rentPerHour) : null,
        deposit: vehicle.deposit != null ? Number(vehicle.deposit) : null,
      },
    }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message || "Invalid input" }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }
}

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["AVAILABLE", "RESERVED", "SOLD", "MAINTENANCE"]).optional(),
  price: z.number().positive().optional(),
  forSale: z.boolean().optional(),
  forRent: z.boolean().optional(),
  location: z.string().optional(),
  description: z.string().optional(),
  rentPerDay: z.number().optional(),
  deposit: z.number().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const data = patchSchema.parse(await req.json());
    const { id, ...rest } = data;
    const vehicle = await prisma.vehicle.update({ where: { id }, data: rest, select: vehicleSelect });
    return NextResponse.json({
      vehicle: {
        ...vehicle,
        price: Number(vehicle.price),
        rentPerDay: vehicle.rentPerDay != null ? Number(vehicle.rentPerDay) : null,
        rentPerHour: vehicle.rentPerHour != null ? Number(vehicle.rentPerHour) : null,
        deposit: vehicle.deposit != null ? Number(vehicle.deposit) : null,
      },
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await prisma.vehicleImage.deleteMany({ where: { vehicleId: id } });
    await prisma.vehicle.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
