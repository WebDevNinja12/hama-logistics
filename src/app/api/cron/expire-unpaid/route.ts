import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { unpaidExpiryHours } from "@/lib/payments";

/**
 * Vercel Cron: cancel unpaid / unproven payments older than UNPAID_ORDER_EXPIRY_HOURS (default 24).
 * Secure with CRON_SECRET header.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const hours = unpaidExpiryHours();
  const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);

  const expired = await prisma.payment.findMany({
    where: {
      status: { in: ["PENDING", "AWAITING_PROOF"] },
      createdAt: { lt: cutoff },
    },
  });

  let count = 0;
  for (const p of expired) {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: p.id },
        data: {
          status: "FAILED",
          rejectionReason: `Expired after ${hours}h without confirmed payment`,
        },
      });
      if (p.saleOrderId) {
        await tx.saleOrder.updateMany({
          where: { id: p.saleOrderId, status: { in: ["PENDING", "PENDING_PAYMENT"] } },
          data: { status: "CANCELLED" },
        });
      }
      if (p.rentalBookingId) {
        await tx.rentalBooking.updateMany({
          where: { id: p.rentalBookingId, status: { in: ["PENDING", "PENDING_PAYMENT"] } },
          data: { status: "CANCELLED" },
        });
      }
      if (p.flightBookingId) {
        await tx.flightBooking.updateMany({
          where: { id: p.flightBookingId, status: { in: ["PENDING", "PENDING_PAYMENT"] } },
          data: { status: "CANCELLED" },
        });
      }
      if (p.transportTicketId) {
        const ticket = await tx.transportTicket.findUnique({
          where: { id: p.transportTicketId },
        });
        if (ticket && ticket.status === "VALID") {
          await tx.transportTicket.update({
            where: { id: ticket.id },
            data: { status: "CANCELLED" },
          });
          await tx.schedule.update({
            where: { id: ticket.scheduleId },
            data: { availableSeats: { increment: 1 } },
          });
        }
      }
      await tx.notification.create({
        data: {
          userId: p.userId,
          channel: "in_app",
          title: "Payment expired",
          body: `Payment ${p.reference} expired after ${hours} hours. Please create a new order if still needed.`,
        },
      });
    });
    count++;
  }

  return NextResponse.json({ expired: count, cutoff: cutoff.toISOString() });
}
