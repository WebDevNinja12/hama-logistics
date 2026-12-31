import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { assertAdminServiceKey } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!process.env.ADMIN_SERVICE_KEY?.trim()) {
    return NextResponse.json(
      { error: "ADMIN_SERVICE_KEY not configured" },
      { status: 503 }
    );
  }
  if (!assertAdminServiceKey(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const role = req.nextUrl.searchParams.get("role") || undefined;
  const take = Math.min(Number(req.nextUrl.searchParams.get("limit") || 100), 200);

  const users = await prisma.user.findMany({
    where: {
      ...(role
        ? {
            role: role as
              | "CUSTOMER"
              | "ADMIN"
              | "SUPER_ADMIN"
              | "DRIVER"
              | "VENDOR",
          }
        : {
            role: { in: ["ADMIN", "SUPER_ADMIN", "DRIVER", "VENDOR"] },
          }),
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      email: true,
      phone: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id,
      email: u.email || `${u.id}@logistics.local`,
      name: [u.firstName, u.lastName].filter(Boolean).join(" ") || u.email || u.id,
      role: u.role,
      isActive: u.isActive,
      status: u.isActive ? "ACTIVE" : "SUSPENDED",
      phone: u.phone,
      createdAt: u.createdAt,
    })),
    count: users.length,
  });
}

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
