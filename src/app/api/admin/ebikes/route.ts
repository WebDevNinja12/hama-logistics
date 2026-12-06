import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateRef } from "@/lib/utils";

async function requireAdmin() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) return null;
  return session;
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [stations, bikes, activeRides] = await Promise.all([
    prisma.station.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { bikes: true } } } }),
    prisma.eBike.findMany({
      orderBy: { createdAt: "desc" },
      include: { station: true, rides: { where: { status: "ACTIVE" }, take: 1 } },
    }),
    prisma.ride.findMany({
      where: { status: "ACTIVE" },
      include: {
        user: { select: { firstName: true, lastName: true, phone: true } },
        eBike: true,
      },
    }),
  ]);

  return NextResponse.json({
    stations,
    bikes: bikes.map((b) => ({ ...b, inUse: b.rides.length > 0 })),
    activeRides,
  });
}

const stationSchema = z.object({
  kind: z.literal("station"),
  name: z.string().min(2),
  address: z.string().min(3),
  lat: z.number(),
  lng: z.number(),
  isActive: z.boolean().optional(),
});

const bikeSchema = z.object({
  kind: z.literal("bike"),
  code: z.string().min(2),
  stationId: z.string().optional().nullable(),
  battery: z.number().int().min(0).max(100).optional(),
  isFaulty: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

const forceEndSchema = z.object({
  kind: z.literal("force_end"),
  rideId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const kind = body.kind as string;

    if (kind === "station") {
      const data = stationSchema.parse(body);
      const station = await prisma.station.create({
        data: {
          name: data.name,
          address: data.address,
          lat: data.lat,
          lng: data.lng,
          isActive: data.isActive ?? true,
        },
      });
      return NextResponse.json({ station }, { status: 201 });
    }

    if (kind === "bike") {
      const data = bikeSchema.parse(body);
      const bike = await prisma.eBike.create({
        data: {
          code: data.code,
          stationId: data.stationId || null,
          battery: data.battery ?? 100,
          isFaulty: data.isFaulty ?? false,
          isActive: data.isActive ?? true,
          qrCode: generateRef("BK"),
        },
      });
      return NextResponse.json({ bike }, { status: 201 });
    }

    if (kind === "force_end") {
      const data = forceEndSchema.parse(body);
      const ride = await prisma.ride.findUnique({ where: { id: data.rideId } });
      if (!ride || ride.status !== "ACTIVE") {
        return NextResponse.json({ error: "Active ride not found" }, { status: 404 });
      }
      const endedAt = new Date();
      const durationMin = Math.max(1, Math.ceil((endedAt.getTime() - ride.startedAt.getTime()) / 60000));
      const updated = await prisma.ride.update({
        where: { id: ride.id },
        data: { status: "COMPLETED", endedAt, durationMin, amount: 0 },
      });
      await prisma.auditLog.create({
        data: { userId: session.sub, action: "RIDE_FORCE_END", entity: "Ride", entityId: ride.id },
      });
      return NextResponse.json({ ride: updated });
    }

    return NextResponse.json({ error: "Unknown kind" }, { status: 400 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Request failed" }, { status: 500 });
  }
}

const patchBikeSchema = z.object({
  id: z.string().min(1),
  battery: z.number().int().min(0).max(100).optional(),
  isFaulty: z.boolean().optional(),
  isActive: z.boolean().optional(),
  stationId: z.string().nullable().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = patchBikeSchema.parse(await req.json());
    const bike = await prisma.eBike.update({
      where: { id: body.id },
      data: {
        ...(body.battery !== undefined ? { battery: body.battery } : {}),
        ...(body.isFaulty !== undefined ? { isFaulty: body.isFaulty } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        ...(body.stationId !== undefined ? { stationId: body.stationId } : {}),
      },
    });
    return NextResponse.json({ bike });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
