import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { assertAdminServiceKey } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!process.env.ADMIN_SERVICE_KEY?.trim()) {
    return NextResponse.json(
      { error: "ADMIN_SERVICE_KEY not configured" },
      { status: 503 }
    );
  }
  if (!assertAdminServiceKey(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "")
    .toLowerCase()
    .trim();
  const action = String(body.action || "REVOKE").toUpperCase();
  if (!email) {
    return NextResponse.json({ error: "email required" }, { status: 400 });
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
  });
  if (!user) {
    return NextResponse.json({ ok: true, message: "no logistics user" });
  }

  const activate = action === "REACTIVATE";
  await prisma.user.update({
    where: { id: user.id },
    data: { isActive: activate },
  });

  return NextResponse.json({
    ok: true,
    message: activate ? "reactivated" : "revoked",
    email: user.email,
    isActive: activate,
  });
}
