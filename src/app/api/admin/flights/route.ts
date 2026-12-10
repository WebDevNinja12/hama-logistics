import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const flights = await prisma.flightBooking.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      passengers: true,
    },
  });
  return NextResponse.json({
    flights: flights.map((f) => ({ ...f, totalAmount: Number(f.totalAmount) })),
  });
}

const schema = z.object({
  id: z.string(),
  action: z.enum(["quote", "confirm", "eticket", "cancel"]),
  totalAmount: z.number().positive().optional(),
  airline: z.string().optional(),
  flightNumber: z.string().optional(),
  eticketUrl: z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const data = schema.parse(await req.json());
    const existing = await prisma.flightBooking.findUnique({ where: { id: data.id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    let status = existing.status;
    if (data.action === "quote") status = "PENDING_PAYMENT" as never;
    if (data.action === "confirm") status = "CONFIRMED" as never;
    if (data.action === "cancel") status = "CANCELLED" as never;
    if (data.action === "eticket") status = "CONFIRMED" as never;

    const flight = await prisma.flightBooking.update({
      where: { id: data.id },
      data: {
        status,
        totalAmount: data.totalAmount ?? existing.totalAmount,
        airline: data.airline ?? existing.airline,
        flightNumber: data.flightNumber ?? existing.flightNumber,
        eticketUrl: data.eticketUrl ?? existing.eticketUrl,
      },
    });

    await prisma.notification.create({
      data: {
        userId: flight.userId,
        channel: "in_app",
        title: data.action === "quote" ? "Flight quote ready" : "Flight update",
        body: `Your flight ${flight.origin} → ${flight.destination} is now ${String(status).replace(/_/g, " ")}.`,
      },
    }).catch(() => {});

    return NextResponse.json({ flight: { ...flight, totalAmount: Number(flight.totalAmount) } });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
