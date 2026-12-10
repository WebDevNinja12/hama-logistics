import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

function requireAdmin(session: { role: string } | null) {
  return session && ["ADMIN", "SUPER_ADMIN"].includes(session.role);
}

export async function GET() {
  try {
    const session = await getSession();
    if (!requireAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const shipments = await prisma.shipment.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        user: { select: { firstName: true, lastName: true, email: true, phone: true } },
        events: { orderBy: { createdAt: "desc" }, take: 3 },
      },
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
    return NextResponse.json({ error: "Failed to load", shipments: [] }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!requireAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = z.object({
      id: z.string(),
      status: z.enum(["ORDER_PLACED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]),
      note: z.string().optional(),
      location: z.string().optional(),
    }).parse(await req.json());
    const shipment = await prisma.$transaction(async (tx) => {
      const updated = await tx.shipment.update({ where: { id: body.id }, data: { status: body.status } });
      await tx.shipmentEvent.create({
        data: {
          shipmentId: body.id,
          status: body.status,
          note: body.note || `Status set to ${body.status}`,
          location: body.location,
        },
      });
      await tx.notification.create({
        data: {
          userId: updated.userId,
          channel: "in_app",
          title: "Shipment update",
          body: `${updated.trackingNumber}: ${body.status.replace(/_/g, " ")}`,
        },
      });
      return updated;
    });
    return NextResponse.json({ shipment });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
