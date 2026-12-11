import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateRef } from "@/lib/utils";
import { buildReceipt } from "@/lib/receipts";

const schema = z.object({
  amountNgn: z.number().positive(),
  description: z.string().min(1),
  saleOrderId: z.string().optional(),
  rentalBookingId: z.string().optional(),
  flightBookingId: z.string().optional(),
  transportTicketId: z.string().optional(),
  shipmentId: z.string().optional(),
});

/** Instant debit from wallet when balance is sufficient. */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const body = schema.parse(await req.json());

    const wallet = await prisma.wallet.findUnique({ where: { userId: session.sub } });
    if (!wallet || Number(wallet.balance) < body.amountNgn) {
      return NextResponse.json(
        { error: "Insufficient wallet balance. Top up or pay by bank transfer." },
        { status: 400 }
      );
    }

    const reference = generateRef("WAL");
    const user = await prisma.user.findUnique({ where: { id: session.sub } });
    const receipt = buildReceipt({
      reference,
      amountNgn: body.amountNgn,
      customerName: user ? `${user.firstName} ${user.lastName}` : "Customer",
      description: body.description,
    });

    const payment = await prisma.$transaction(async (tx) => {
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: body.amountNgn } },
      });
      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: "debit",
          amount: body.amountNgn,
          description: body.description,
          reference,
        },
      });

      const p = await tx.payment.create({
        data: {
          userId: session.sub,
          amount: body.amountNgn,
          currency: "NGN",
          method: "WALLET",
          status: "SUCCESS",
          reference,
          description: body.description,
          qrCode: receipt.qrPayload || receipt.verifyUrl,
          receiptUrl: receipt.verifyUrl || receipt.qrPayload,
          saleOrderId: body.saleOrderId,
          rentalBookingId: body.rentalBookingId,
          flightBookingId: body.flightBookingId,
          transportTicketId: body.transportTicketId,
          shipmentId: body.shipmentId,
        },
      });

      if (body.shipmentId) {
        await tx.shipment.update({
          where: { id: body.shipmentId },
          data: { finalPrice: body.amountNgn },
        });
      }
      if (body.rentalBookingId) {
        await tx.rentalBooking.update({
          where: { id: body.rentalBookingId },
          data: { status: "CONFIRMED" },
        });
      }
      if (body.saleOrderId) {
        await tx.saleOrder.update({
          where: { id: body.saleOrderId },
          data: { status: "PAID" },
        });
      }
      if (body.flightBookingId) {
        await tx.flightBooking.update({
          where: { id: body.flightBookingId },
          data: { status: "CONFIRMED" },
        });
      }
      if (body.transportTicketId) {
        await tx.transportTicket.update({
          where: { id: body.transportTicketId },
          data: { status: "VALID" },
        });
      }

      return p;
    });

    return NextResponse.json({
      payment: {
        id: payment.id,
        reference: payment.reference,
        status: payment.status,
        amount: Number(payment.amount),
      },
      receipt,
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Wallet payment failed" }, { status: 500 });
  }
}
