import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const bookings = await prisma.rentalBooking.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { firstName: true, lastName: true, email: true, phone: true } },
      vehicle: { select: { make: true, model: true, year: true } },
    },
  });
  return NextResponse.json({
    bookings: bookings.map((b) => ({
      ...b,
      totalAmount: Number(b.totalAmount),
      depositAmount: Number(b.depositAmount),
    })),
  });
}
