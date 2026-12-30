import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { assertAdminServiceKey } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!assertAdminServiceKey(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const reason = z.string().max(500).optional().parse(body.reason);

  const user = await prisma.user
    .update({
      where: { id: params.id },
      data: { isActive: false },
      select: { id: true, email: true, isActive: true },
    })
    .catch(() => null);

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  await prisma.auditLog.create({
    data: {
      action: "ENTERPRISE_REVOKE",
      entity: "User",
      entityId: user.id,
      meta: { reason: reason || null },
    },
  });

  return NextResponse.json({ ok: true, user });
}
