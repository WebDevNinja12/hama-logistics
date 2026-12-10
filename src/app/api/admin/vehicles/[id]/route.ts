import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function requireAdmin() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) return null;
  return session;
}

const patchSchema = z.object({
  category: z.enum(["CAR", "BIKE", "BUS", "TRUCK", "JET", "HELICOPTER", "OTHER"]).optional(),
  make: z.string().min(1).optional(),
  model: z.string().min(1).optional(),
  year: z.number().int().min(1980).max(2035).optional(),
  price: z.number().positive().optional(),
  condition: z.enum(["NEW", "USED", "CERTIFIED"]).optional(),
  mileage: z.number().int().optional().nullable(),
  location: z.string().min(2).optional(),
  description: z.string().optional().nullable(),
  status: z.enum(["AVAILABLE", "RESERVED", "SOLD", "MAINTENANCE"]).optional(),
  forSale: z.boolean().optional(),
  forRent: z.boolean().optional(),
  rentPerDay: z.number().optional().nullable(),
  rentPerHour: z.number().optional().nullable(),
  deposit: z.number().optional().nullable(),
  seats: z.number().int().optional().nullable(),
  transmission: z.string().optional().nullable(),
  fuelType: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const data = patchSchema.parse(await req.json());
    const vehicle = await prisma.vehicle.update({
      where: { id: params.id },
      data: {
        ...data,
        price: data.price,
        rentPerDay: data.rentPerDay === null ? null : data.rentPerDay,
        rentPerHour: data.rentPerHour === null ? null : data.rentPerHour,
        deposit: data.deposit === null ? null : data.deposit,
      },
      select: {
        id: true,
        make: true,
        model: true,
        year: true,
        price: true,
        status: true,
        location: true,
        forSale: true,
        forRent: true,
        category: true,
      },
    });
    return NextResponse.json({
      vehicle: { ...vehicle, price: Number(vehicle.price) },
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message || "Invalid input" }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not update vehicle" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    await prisma.vehicle.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not delete vehicle" }, { status: 500 });
  }
}
