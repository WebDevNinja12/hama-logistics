import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

const vehicleSelect = {
  id: true, category: true, make: true, model: true, year: true, price: true,
  condition: true, mileage: true, location: true, description: true, status: true,
  forSale: true, forRent: true, rentPerDay: true, rentPerHour: true, deposit: true,
  seats: true, transmission: true, fuelType: true, color: true, createdAt: true,
  images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { id: true, url: true } },
};

function requireAdmin(session: { role: string } | null) {
  return session && ["ADMIN", "SUPER_ADMIN"].includes(session.role);
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!requireAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const take = Math.min(Number(req.nextUrl.searchParams.get("limit")) || 50, 100);
    const vehicles = await prisma.vehicle.findMany({ orderBy: { createdAt: "desc" }, take, select: vehicleSelect });
    return NextResponse.json({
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
  condition: z.enum(["NEW", "USED", "CERTIFIED"]).default("USED"),
  location: z.string().min(2),
  description: z.string().optional(),
  status: z.enum(["AVAILABLE", "RESERVED", "SOLD", "MAINTENANCE"]).default("AVAILABLE"),
  forSale: z.boolean().default(true),
  forRent: z.boolean().default(false),
  rentPerDay: z.number().optional(),
  imageUrl: z.string().url().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!requireAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = createSchema.parse(await req.json());
    const vehicle = await prisma.vehicle.create({
      data: {
        category: body.category, make: body.make, model: body.model, year: body.year,
        price: body.price, condition: body.condition, location: body.location,
        description: body.description, status: body.status, forSale: body.forSale,
        forRent: body.forRent, rentPerDay: body.rentPerDay,
        ...(body.imageUrl ? { images: { create: { url: body.imageUrl, sortOrder: 0 } } } : {}),
      },
      select: vehicleSelect,
    });
    return NextResponse.json({ vehicle: { ...vehicle, price: Number(vehicle.price) } }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message || "Invalid input" }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Could not create vehicle" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!requireAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = z.object({
      id: z.string(),
      status: z.enum(["AVAILABLE", "RESERVED", "SOLD", "MAINTENANCE"]).optional(),
      price: z.number().positive().optional(),
      forSale: z.boolean().optional(),
      forRent: z.boolean().optional(),
    }).parse(await req.json());
    const { id, ...data } = body;
    const vehicle = await prisma.vehicle.update({ where: { id }, data, select: vehicleSelect });
    return NextResponse.json({ vehicle: { ...vehicle, price: Number(vehicle.price) } });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!requireAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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
