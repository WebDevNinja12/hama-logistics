import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateRef } from "@/lib/utils";

export async function GET() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const [stations, bikes, activeRides] = await Promise.all([
      prisma.station.findMany({ orderBy: { name: "asc" } }),
      prisma.eBike.findMany({ include: { station: true }, orderBy: { createdAt: "desc" } }),
      prisma.ride.findMany({
        where: { status: "ACTIVE" },
        include: {
          eBike: true,
          user: { select: { firstName: true, lastName: true } },
        },
        take: 20,
      }),
    ]);
    return NextResponse.json({
      stations,
      bikes,
      activeRides: activeRides.map((r) => ({ id: r.id, bike: r.eBike, user: r.user })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to load", stations: [], bikes: [], activeRides: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await req.json();
    if (body.type === "station") {
      const station = await prisma.station.create({
        data: {
          name: body.name,
          address: body.address || body.name,
          lat: Number(body.lat) || 6.5244,
          lng: Number(body.lng) || 3.3792,
        },
      });
      return NextResponse.json({ station }, { status: 201 });
    }
    const code = body.code || generateRef("BK").slice(0, 10);
    const bike = await prisma.eBike.create({
      data: {
        code,
        qrCode: body.qrCode || `QR-${code}`,
        stationId: body.stationId || null,
        battery: body.battery ?? 100,
      },
    });
    return NextResponse.json({ bike }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await req.json();
    if (body.action === "force_end" && body.rideId) {
      const ride = await prisma.ride.update({
        where: { id: body.rideId },
        data: { endedAt: new Date(), status: "COMPLETED" },
      });
      return NextResponse.json({ ride });
    }
    if (body.bikeId) {
      const bike = await prisma.eBike.update({
        where: { id: body.bikeId },
        data: { isActive: body.isActive ?? undefined, isFaulty: body.isFaulty ?? undefined },
      });
      return NextResponse.json({ bike });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const id = req.nextUrl.searchParams.get("id");
  const type = req.nextUrl.searchParams.get("type") || "bike";
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  try {
    if (type === "station") {
      await prisma.eBike.updateMany({ where: { stationId: id }, data: { stationId: null } });
      await prisma.station.delete({ where: { id } });
    } else {
      await prisma.eBike.delete({ where: { id } });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
