import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const items = await prisma.wishlistItem.findMany({
      where: { userId: session.sub },
      orderBy: { createdAt: "desc" },
      include: {
        vehicle: {
          select: {
            id: true,
            make: true,
            model: true,
            year: true,
            price: true,
            status: true,
            location: true,
            images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } },
          },
        },
      },
    });
    return NextResponse.json({
      items: items.map((i) => ({
        id: i.id,
        vehicleId: i.vehicleId,
        createdAt: i.createdAt,
        vehicle: {
          ...i.vehicle,
          price: Number(i.vehicle.price),
          image: i.vehicle.images[0]?.url || null,
        },
      })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not load wishlist", items: [] }, { status: 500 });
  }
}

const addSchema = z.object({ vehicleId: z.string().min(1) });

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const { vehicleId } = addSchema.parse(await req.json());
    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
    }
    const item = await prisma.wishlistItem.upsert({
      where: { userId_vehicleId: { userId: session.sub, vehicleId } },
      create: { userId: session.sub, vehicleId },
      update: {},
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not add to wishlist" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const vehicleId = req.nextUrl.searchParams.get("vehicleId");
    if (!vehicleId) {
      return NextResponse.json({ error: "vehicleId required" }, { status: 400 });
    }
    await prisma.wishlistItem.deleteMany({
      where: { userId: session.sub, vehicleId },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not remove from wishlist" }, { status: 500 });
  }
}
