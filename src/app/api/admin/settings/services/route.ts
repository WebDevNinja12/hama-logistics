import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getServiceFlags } from "@/lib/services";

export async function GET() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const flags = await getServiceFlags();
  return NextResponse.json({ services: flags });
}

const schema = z.object({
  vehicles: z.boolean(),
  rentals: z.boolean(),
  flights: z.boolean(),
  tickets: z.boolean(),
  rides: z.boolean(),
  shipments: z.boolean(),
});

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = schema.parse(await req.json());
    await prisma.setting.upsert({
      where: { key: "services_enabled" },
      create: { key: "services_enabled", value: body, updatedBy: session.sub },
      update: { value: body, updatedBy: session.sub },
    });
    return NextResponse.json({ services: body });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not save" }, { status: 500 });
  }
}
