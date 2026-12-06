import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function requireAdmin() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) return null;
  return session;
}

export async function GET(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const status = req.nextUrl.searchParams.get("status") || undefined;

  const bookings = await prisma.flightBooking.findMany({
    where: status ? { status: status as never } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
      passengers: true,
      payments: { orderBy: { createdAt: "desc" }, take: 2 },
    },
  });

  return NextResponse.json({
    bookings: bookings.map((b) => ({
      ...b,
      totalAmount: Number(b.totalAmount),
    })),
  });
}

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "PENDING_PAYMENT", "PAID", "CONFIRMED", "CANCELLED"]).optional(),
  airline: z.string().optional(),
  flightNumber: z.string().optional(),
  totalAmount: z.number().positive().optional(),
  eticketUrl: z.string().url().optional().or(z.literal("")),
  quoteNote: z.string().optional(),
});

/** Admin: update quote details, confirm, or upload e-ticket URL. */
export async function PATCH(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = patchSchema.parse(await req.json());
    const existing = await prisma.flightBooking.findUnique({ where: { id: body.id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const updated = await prisma.flightBooking.update({
      where: { id: body.id },
      data: {
        ...(body.status ? { status: body.status as never } : {}),
        ...(body.airline !== undefined ? { airline: body.airline } : {}),
        ...(body.flightNumber !== undefined ? { flightNumber: body.flightNumber } : {}),
        ...(body.totalAmount !== undefined ? { totalAmount: body.totalAmount } : {}),
        ...(body.eticketUrl !== undefined ? { eticketUrl: body.eticketUrl || null } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.sub,
        action: "FLIGHT_UPDATE",
        entity: "FlightBooking",
        entityId: body.id,
        meta: body as object,
      },
    });

    if (body.status === "CONFIRMED" || body.eticketUrl) {
      await prisma.notification.create({
        data: {
          userId: existing.userId,
          channel: "in_app",
          title: body.eticketUrl ? "E-ticket ready" : "Flight confirmed",
          body:
            body.quoteNote ||
            (body.eticketUrl
              ? "Your e-ticket is available in the flights dashboard."
              : `Flight ${existing.origin} → ${existing.destination} was updated.`),
        },
      });
    }

    return NextResponse.json({
      booking: { ...updated, totalAmount: Number(updated.totalAmount) },
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
