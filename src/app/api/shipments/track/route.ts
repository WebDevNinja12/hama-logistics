import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const number = req.nextUrl.searchParams.get("number")?.trim();
    if (!number) {
      return NextResponse.json({ error: "Tracking number required" }, { status: 400 });
    }
    const shipment = await prisma.shipment.findUnique({
      where: { trackingNumber: number },
      include: { events: { orderBy: { createdAt: "asc" } } },
    });
    if (!shipment) {
      return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
    }
    return NextResponse.json({
      shipment: {
        ...shipment,
        estimatedPrice: Number(shipment.estimatedPrice),
        finalPrice: shipment.finalPrice != null ? Number(shipment.finalPrice) : null,
      },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Tracking unavailable" }, { status: 500 });
  }
}
