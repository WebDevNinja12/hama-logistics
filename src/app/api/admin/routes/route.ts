import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { isTicketMode } from "@/lib/tickets";

async function requireAdmin() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) return null;
  return session;
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const routes = await prisma.route.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      schedules: { orderBy: { departAt: "asc" }, take: 10 },
    },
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
  mode: z.string().refine(isTicketMode, "mode must be train, bus, or car"),
  distanceKm: z.number().positive().optional(),
  durationMin: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

const scheduleSchema = z.object({
  routeId: z.string().min(1),
  operator: z.string().min(1),
  departAt: z.string().min(8),
  arriveAt: z.string().min(8),
  vehicleLabel: z.string().optional(),
  totalSeats: z.number().int().positive(),
  price: z.number().positive(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const kind = body.kind === "schedule" ? "schedule" : "route";

    if (kind === "route") {
      const data = routeSchema.parse(body);
      const route = await prisma.route.create({ data });
      await prisma.auditLog.create({
        data: {
          userId: session.sub,
          action: "ROUTE_CREATE",
          entity: "Route",
          entityId: route.id,
        },
      });
      return NextResponse.json({ route }, { status: 201 });
    }

    const data = scheduleSchema.parse(body);
    const schedule = await prisma.schedule.create({
      data: {
        routeId: data.routeId,
        operator: data.operator,
        departAt: new Date(data.departAt),
        arriveAt: new Date(data.arriveAt),
        vehicleLabel: data.vehicleLabel || null,
        totalSeats: data.totalSeats,
        availableSeats: data.totalSeats,
        price: data.price,
      },
    });
    await prisma.auditLog.create({
      data: {
        userId: session.sub,
        action: "SCHEDULE_CREATE",
        entity: "Schedule",
        entityId: schedule.id,
      },
    });
    return NextResponse.json(
      { schedule: { ...schedule, price: Number(schedule.price) } },
      { status: 201 }
    );
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }
}
