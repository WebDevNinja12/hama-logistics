import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: params.id },
      include: { images: { orderBy: { sortOrder: "asc" } } },
    });
    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
    }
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
    console.error(e);
    return NextResponse.json({ error: "Could not load vehicle" }, { status: 500 });
  }
}
