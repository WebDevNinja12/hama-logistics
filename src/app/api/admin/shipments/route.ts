import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const shipments = await prisma.shipment.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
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

const patchSchema = z.object({
  id: z.string(),
  status: z.string().min(2),
  note: z.string().optional(),
  location: z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const data = patchSchema.parse(await req.json());
    const shipment = await prisma.shipment.update({
      where: { id: data.id },
      data: {
        status: data.status as never,
        events: {
          create: {
            status: data.status,
            note: data.note || `Status set to ${data.status}`,
            location: data.location,
          },
        },
      },
      include: { events: { orderBy: { createdAt: "asc" } } },
    });
    await prisma.notification.create({
      data: {
        userId: shipment.userId,
        channel: "in_app",
        title: "Shipment update",
        body: `${shipment.trackingNumber}: ${data.status.replace(/_/g, " ")}`,
      },
    }).catch(() => {});
    return NextResponse.json({ shipment });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
