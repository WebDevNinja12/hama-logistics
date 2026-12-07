import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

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
