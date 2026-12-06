import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { PaymentStatus, ShipmentStatus } from "@prisma/client";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      revenueToday,
      pendingPayments,
      activeShipments,
      openSupport,
    ] = await Promise.all([
      prisma.payment.aggregate({
        where: {
          status: PaymentStatus.SUCCESS,
          createdAt: { gte: todayStart },
        },
        _sum: { amount: true },
      }),
      prisma.payment.count({
        where: {
          status: {
            in: [PaymentStatus.PENDING, PaymentStatus.AWAITING_PROOF],
          },
        },
      }),
      prisma.shipment.count({
        where: {
          status: {
            in: [
              ShipmentStatus.ORDER_PLACED,
              ShipmentStatus.PICKED_UP,
              ShipmentStatus.IN_TRANSIT,
              ShipmentStatus.OUT_FOR_DELIVERY,
            ],
          },
        },
      }),
      prisma.supportTicket.count({
        where: { status: "open" },
      }),
    ]);

    return NextResponse.json({
      revenueToday: revenueToday._sum.amount ?? 0,
      pendingPayments,
      activeShipments,
      openSupport,
    });
  } catch (err) {
    console.error("Admin stats error:", err);
    return NextResponse.json({ error: "Failed to load stats" }, { status: 500 });
  }
}
