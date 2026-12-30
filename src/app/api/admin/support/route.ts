import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

function requireAdmin(session: { role: string } | null) {
  return session && ["ADMIN", "SUPER_ADMIN"].includes(session.role);
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!requireAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const status = req.nextUrl.searchParams.get("status") || undefined;
  const tickets = await prisma.supportTicket.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: {
        select: { id: true, firstName: true, lastName: true, email: true, phone: true },
      },
    },
  });
  return NextResponse.json({ tickets });
}

const patchSchema = z.object({
  id: z.string(),
  status: z.enum(["open", "in_progress", "resolved", "closed"]),
});

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!requireAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const body = patchSchema.parse(await req.json());
    const ticket = await prisma.supportTicket.update({
      where: { id: body.id },
      data: { status: body.status },
    });
    return NextResponse.json({ ticket });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
