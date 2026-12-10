import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const bookings = await prisma.rentalBooking.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: { select: { firstName: true, lastName: true } },
      vehicle: { select: { make: true, model: true, year: true } },
    },
  });
  return NextResponse.json({
    bookings: bookings.map((b) => ({
      ...b,
      totalAmount: Number(b.totalAmount),
      depositAmount: b.depositAmount != null ? Number(b.depositAmount) : null,
    })),
  });
}

const schema = z.object({
  id: z.string(),
  status: z.enum(["PENDING", "PENDING_PAYMENT", "PAID", "CONFIRMED", "ACTIVE", "COMPLETED", "RETURNED", "CANCELLED"]),
  note: z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const data = schema.parse(await req.json());
    const booking = await prisma.rentalBooking.update({
      where: { id: data.id },
      data: { status: data.status as never },
    });
    await prisma.notification.create({
      data: {
        userId: booking.userId,
        channel: "in_app",
        title: "Rental update",
        body: `Your rental is now ${data.status.replace(/_/g, " ")}.${data.note ? " " + data.note : ""}`,
      },
    }).catch(() => {});
    return NextResponse.json({ booking });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
