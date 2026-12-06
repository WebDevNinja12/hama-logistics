import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function requireStaff() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN", "DRIVER"].includes(session.role)) {
    return null;
  }
  return session;
}

const schema = z.object({
  qrCode: z.string().min(3),
  action: z.enum(["check", "use"]).default("check"),
});

/** Staff scan page: validate ticket QR and optionally mark USED. */
export async function POST(req: NextRequest) {
  try {
    const session = await requireStaff();
    if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = schema.parse(await req.json());
    const ticket = await prisma.transportTicket.findFirst({
      where: { qrCode: body.qrCode },
      include: {
        user: { select: { firstName: true, lastName: true, phone: true } },
        schedule: { include: { route: true } },
        payments: { where: { status: "SUCCESS" }, take: 1 },
      },
    });

    if (!ticket) {
      return NextResponse.json({ valid: false, error: "Ticket not found" }, { status: 404 });
    }

    const paid =
      ticket.payments.length > 0 ||
      ticket.status === "VALID";

    if (body.action === "use") {
      if (ticket.status !== "VALID") {
        return NextResponse.json(
          { valid: false, error: `Ticket is ${ticket.status}`, ticket },
          { status: 400 }
        );
      }
      if (!paid) {
        return NextResponse.json(
          { valid: false, error: "Ticket payment not confirmed" },
          { status: 400 }
        );
      }
      const updated = await prisma.transportTicket.update({
        where: { id: ticket.id },
        data: { status: "USED" },
      });
      await prisma.auditLog.create({
        data: {
          userId: session.sub,
          action: "TICKET_USE",
          entity: "TransportTicket",
          entityId: ticket.id,
        },
      });
      return NextResponse.json({
        valid: true,
        used: true,
        ticket: {
          id: updated.id,
          status: updated.status,
          seatNumber: updated.seatNumber,
          passenger: ticket.user,
          route: `${ticket.schedule.route.origin} → ${ticket.schedule.route.destination}`,
          departAt: ticket.schedule.departAt,
        },
      });
    }

    return NextResponse.json({
      valid: ticket.status === "VALID" && paid,
      ticket: {
        id: ticket.id,
        status: ticket.status,
        seatNumber: ticket.seatNumber,
        qrCode: ticket.qrCode,
        price: Number(ticket.price),
        passenger: ticket.user,
        route: `${ticket.schedule.route.origin} → ${ticket.schedule.route.destination}`,
        mode: ticket.schedule.route.mode,
        departAt: ticket.schedule.departAt,
        paid,
      },
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Validation failed" }, { status: 500 });
  }
}
