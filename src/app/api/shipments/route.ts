import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { estimateShipmentPrice } from "@/lib/shipment";
import { generateTrackingNumber } from "@/lib/utils";

const schema = z.object({
  pickupAddress: z.string().min(5),
  deliveryAddress: z.string().min(5),
  itemType: z.string().min(1),
  weightKg: z.number().positive(),
  lengthCm: z.number().optional(),
  widthCm: z.number().optional(),
  heightCm: z.number().optional(),
  speed: z.enum(["SAME_DAY", "EXPRESS", "STANDARD"]).default("STANDARD"),
  insured: z.boolean().optional(),
  distanceKm: z.number().optional(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const data = schema.parse(await req.json());
    const estimatedPrice = estimateShipmentPrice({
      weightKg: data.weightKg,
      speed: data.speed,
      distanceKm: data.distanceKm,
      insured: data.insured,
    });
    const trackingNumber = generateTrackingNumber();
    const shipment = await prisma.shipment.create({
      data: {
        trackingNumber,
        userId: session.sub,
        pickupAddress: data.pickupAddress,
        deliveryAddress: data.deliveryAddress,
        itemType: data.itemType,
        weightKg: data.weightKg,
        lengthCm: data.lengthCm,
        widthCm: data.widthCm,
        heightCm: data.heightCm,
        speed: data.speed,
        insured: data.insured ?? false,
        estimatedPrice,
        notes: data.notes,
        events: { create: { status: "ORDER_PLACED", note: "Shipment order created" } },
      },
      include: { events: true },
    });
    return NextResponse.json({
      shipment: {
        ...shipment,
        estimatedPrice: Number(shipment.estimatedPrice),
        finalPrice: shipment.finalPrice != null ? Number(shipment.finalPrice) : null,
      },
    }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not create shipment" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const shipments = await prisma.shipment.findMany({
      where: { userId: session.sub },
      orderBy: { createdAt: "desc" },
      include: { events: { orderBy: { createdAt: "asc" } } },
    });
    return NextResponse.json({
      shipments: shipments.map((s) => ({
        ...s,
        estimatedPrice: Number(s.estimatedPrice),
        finalPrice: s.finalPrice != null ? Number(s.finalPrice) : null,
      })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not load shipments", shipments: [] }, { status: 500 });
  }
}
