import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { isHighValueCategory } from "@/lib/sales";

const schema = z.object({
  vehicleId: z.string().min(1),
  message: z.string().min(5),
  preferredDate: z.string().optional(),
  phone: z.string().optional(),
});

/** Request quote / inspection for high-value assets (jets, etc.). */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const body = schema.parse(await req.json());
    const vehicle = await prisma.vehicle.findUnique({ where: { id: body.vehicleId } });
    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
    }

    await prisma.notification.create({
      data: {
        userId: session.sub,
        channel: "in_app",
        title: "Quote request received",
        body: `We received your enquiry for ${vehicle.make} ${vehicle.model}. Sales will follow up.`,
      },
    });

    // Staff visibility via support ticket
    await prisma.supportTicket.create({
      data: {
        userId: session.sub,
        subject: `Quote: ${vehicle.make} ${vehicle.model} (${vehicle.year})`,
        message: [
          `Vehicle ID: ${vehicle.id}`,
          `Category: ${vehicle.category}`,
          isHighValueCategory(vehicle.category) ? "High-value asset" : "Standard",
          body.preferredDate ? `Preferred date: ${body.preferredDate}` : null,
          body.phone ? `Phone: ${body.phone}` : null,
          "",
          body.message,
        ]
          .filter(Boolean)
          .join("\n"),
        status: "open",
      },
    });

    return NextResponse.json({ ok: true, message: "Quote request submitted" }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not submit quote request" }, { status: 500 });
  }
}
