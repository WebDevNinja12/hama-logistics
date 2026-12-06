import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const shipments = await prisma.shipment.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { firstName: true, lastName: true, email: true, phone: true } },
    },
  });
  return NextResponse.json({
    shipments: shipments.map((s) => ({
      id: s.id,
      trackingNumber: s.trackingNumber,
      status: s.status,
      pickupAddress: s.pickupAddress,
      deliveryAddress: s.deliveryAddress,
      estimatedPrice: Number(s.estimatedPrice),
      finalPrice: s.finalPrice != null ? Number(s.finalPrice) : null,
      createdAt: s.createdAt,
      user: s.user,
    })),
  });
}
