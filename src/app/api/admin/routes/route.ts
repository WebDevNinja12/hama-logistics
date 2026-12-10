import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const routes = await prisma.route.findMany({
    orderBy: { createdAt: "desc" },
    include: { schedules: { orderBy: { departAt: "asc" }, take: 5 } },
  });
  return NextResponse.json({
    routes: routes.map((r) => ({
      ...r,
      schedules: r.schedules.map((s) => ({ ...s, price: Number(s.price) })),
    })),
  });
}

const routeSchema = z.object({
  origin: z.string().min(2),
  destination: z.string().min(2),
  mode: z.enum(["train", "bus", "car"]),
  distanceKm: z.number().optional(),
  durationMin: z.number().int().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const data = routeSchema.parse(await req.json());
    const route = await prisma.route.create({ data });
    return NextResponse.json({ route }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }
}

const scheduleSchema = z.object({
  routeId: z.string(),
  operator: z.string().min(1),
  departAt: z.string(),
  arriveAt: z.string(),
  vehicleLabel: z.string().optional(),
  totalSeats: z.number().int().positive(),
  price: z.number().positive(),
});

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await req.json();
    if (body.action === "toggle_route") {
      const route = await prisma.route.update({
        where: { id: body.id },
        data: { isActive: body.isActive },
      });
      return NextResponse.json({ route });
    }
    if (body.action === "add_schedule") {
      const data = scheduleSchema.parse(body);
      const schedule = await prisma.schedule.create({
        data: {
          routeId: data.routeId,
          operator: data.operator,
          departAt: new Date(data.departAt),
          arriveAt: new Date(data.arriveAt),
          vehicleLabel: data.vehicleLabel,
          totalSeats: data.totalSeats,
          availableSeats: data.totalSeats,
          price: data.price,
        },
      });
      return NextResponse.json({ schedule: { ...schedule, price: Number(schedule.price) } }, { status: 201 });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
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
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await prisma.schedule.deleteMany({ where: { routeId: id } });
  await prisma.route.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
