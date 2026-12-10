import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { buildReceipt } from "@/lib/receipts";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: params.id },
      include: { user: true },
    });
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }
    if (payment.status !== "AWAITING_PROOF") {
      return NextResponse.json({ error: "Payment is not awaiting confirmation" }, { status: 400 });
    }
    if (!payment.proofUrl) {
      return NextResponse.json({ error: "No proof uploaded" }, { status: 400 });
    }

    const receipt = buildReceipt({
      reference: payment.reference,
      amountNgn: Number(payment.amount),
      customerName: `${payment.user.firstName} ${payment.user.lastName}`,
      description: payment.description,
    });
    const meta = (payment.meta as Record<string, unknown> | null) || {};

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "SUCCESS",
          qrCode: receipt.qrPayload,
          receiptUrl: receipt.verifyUrl,
        },
      });

      if (meta.walletTopUp) {
        const wallet = await tx.wallet.findUnique({ where: { userId: payment.userId } });
        if (wallet) {
          await tx.wallet.update({
            where: { id: wallet.id },
            data: { balance: { increment: payment.amount } },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: wallet.id,
              type: "credit",
              amount: payment.amount,
              description: "Wallet top-up (bank transfer)",
              reference: payment.reference,
            },
          });
        }
      }

      if (payment.shipmentId) {
        await tx.shipment.update({
          where: { id: payment.shipmentId },
          data: { finalPrice: payment.amount },
        });
      }
      if (payment.saleOrderId) {
        const sale = await tx.saleOrder.update({
          where: { id: payment.saleOrderId },
          data: { status: "PAID", agreementUrl: receipt.verifyUrl, qrCode: payment.reference },
        });
        await tx.vehicle.update({ where: { id: sale.vehicleId }, data: { status: "SOLD" } });
      }
      if (payment.rentalBookingId) {
        await tx.rentalBooking.update({ where: { id: payment.rentalBookingId }, data: { status: "CONFIRMED" } });
      }
      if (payment.flightBookingId) {
        await tx.flightBooking.update({ where: { id: payment.flightBookingId }, data: { status: "CONFIRMED" } });
      }
      if (payment.transportTicketId) {
        await tx.transportTicket.update({ where: { id: payment.transportTicketId }, data: { status: "VALID" } });
      }
      if (typeof meta.installmentId === "string") {
        await tx.installment.update({
          where: { id: meta.installmentId },
          data: { status: "SUCCESS", paidAt: new Date(), paymentId: payment.id },
        });
      }

      await tx.notification.create({
        data: {
          userId: payment.userId,
          channel: "in_app",
          title: "Payment approved",
          body: `Payment ${payment.reference} was confirmed. Amount ${Number(payment.amount).toLocaleString("en-NG")} NGN.`,
        },
      });
    });

    return NextResponse.json({ ok: true, reference: payment.reference, receipt });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Approval failed" }, { status: 500 });
  }
}
