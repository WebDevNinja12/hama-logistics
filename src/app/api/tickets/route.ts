import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateRef } from "@/lib/utils";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const tickets = await prisma.transportTicket.findMany({
    where: { userId: session.sub },
    orderBy: { createdAt: "desc" },
    include: {
      schedule: { include: { route: true } },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  return NextResponse.json({
    tickets: tickets.map((t) => ({
      id: t.id,
      seatNumber: t.seatNumber,
      qrCode: t.qrCode,
      status: t.status,
      price: Number(t.price),
      createdAt: t.createdAt,
      schedule: {
        id: t.schedule.id,
        departAt: t.schedule.departAt,
        arriveAt: t.schedule.arriveAt,
        operator: t.schedule.operator,
        origin: t.schedule.route.origin,
        destination: t.schedule.route.destination,
        mode: t.schedule.route.mode,
      },
      latestPayment: t.payments[0]
        ? {
            id: t.payments[0].id,
            status: t.payments[0].status,
            reference: t.payments[0].reference,
          }
        : null,
    })),
  });
}

const createSchema = z.object({
  scheduleId: z.string().min(1),
  seatNumber: z.string().optional(),
});

/**
 * Reserve a seat and create a ticket. Ticket is created immediately so payments.initiate
 * can reference transportTicketId. Unpaid tickets are cancelled by the expire-unpaid cron.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }

    const body = createSchema.parse(await req.json());

    const result = await prisma.$transaction(async (tx) => {
      const schedule = await tx.schedule.findUnique({
        where: { id: body.scheduleId },
        include: { route: true },
      });
      if (!schedule || !schedule.isActive) {
        throw new Error("SCHEDULE_NOT_FOUND");
      }
      if (schedule.availableSeats < 1) {
        throw new Error("SOLD_OUT");
      }
      if (schedule.departAt.getTime() < Date.now()) {
        throw new Error("DEPARTED");
      }

      await tx.schedule.update({
        where: { id: schedule.id },
        data: { availableSeats: { decrement: 1 } },
      });

      const ticket = await tx.transportTicket.create({
        data: {
          userId: session.sub,
          scheduleId: schedule.id,
          seatNumber: body.seatNumber || null,
          qrCode: generateRef("TKT"),
          status: "VALID",
          price: schedule.price,
        },
        include: { schedule: { include: { route: true } } },
      });

      await tx.notification.create({
        data: {
          userId: session.sub,
          channel: "in_app",
          title: "Ticket reserved",
          body: `Seat held on ${schedule.route.origin} → ${schedule.route.destination}. Pay ₦${Number(schedule.price).toLocaleString("en-NG")} to confirm.`,
        },
      });

      return ticket;
    });

    return NextResponse.json(
      {
        ticket: {
          id: result.id,
          qrCode: result.qrCode,
          status: result.status,
          price: Number(result.price),
          seatNumber: result.seatNumber,
          schedule: {
            id: result.schedule.id,
            departAt: result.schedule.departAt,
            origin: result.schedule.route.origin,
            destination: result.schedule.route.destination,
            mode: result.schedule.route.mode,
            operator: result.schedule.operator,
          },
        },
      },
      { status: 201 }
    );
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    const msg = e instanceof Error ? e.message : "";
    if (msg === "SCHEDULE_NOT_FOUND") {
      return NextResponse.json({ error: "Schedule not found" }, { status: 404 });
    }
    if (msg === "SOLD_OUT") {
      return NextResponse.json({ error: "No seats available" }, { status: 409 });
    }
    if (msg === "DEPARTED") {
      return NextResponse.json({ error: "This schedule has already departed" }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not create ticket" }, { status: 500 });
  }
}
