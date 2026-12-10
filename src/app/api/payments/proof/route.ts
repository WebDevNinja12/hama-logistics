import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { uploadToBlob, safeFilename } from "@/lib/blob";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }

    const form = await req.formData();
    const paymentId = String(form.get("paymentId") || "");
    const file = form.get("file");

    if (!paymentId || !(file instanceof File)) {
      return NextResponse.json({ error: "paymentId and file are required" }, { status: 400 });
    }

    const payment = await prisma.payment.findFirst({
      where: { id: paymentId, userId: session.sub },
    });
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }
    if (!["AWAITING_PROOF", "PENDING", "FAILED"].includes(payment.status)) {
      return NextResponse.json({ error: "Proof cannot be uploaded for this payment status" }, { status: 400 });
    }

    const name = safeFilename(file.name || "proof.jpg");
    const { url } = await uploadToBlob(file, {
      filename: `payment-proofs/${Date.now()}-${name}`,
      contentType: file.type || "image/jpeg",
    });

    const updated = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        proofUrl: url,
        status: "AWAITING_PROOF",
        rejectionReason: null,
      },
    });

    return NextResponse.json({
      payment: {
        id: updated.id,
        reference: updated.reference,
        status: updated.status,
        proofUrl: updated.proofUrl,
      },
    });
  } catch (e) {
    console.error(e);
    const msg = e instanceof Error ? e.message : "Upload failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
