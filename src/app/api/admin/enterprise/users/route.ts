import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { assertAdminServiceKey } from "@/lib/auth";

export async function GET(req: NextRequest) {
  if (!assertAdminServiceKey(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const role = req.nextUrl.searchParams.get("role") || undefined;
  const take = Math.min(Number(req.nextUrl.searchParams.get("limit") || 50), 100);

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
        : {}),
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

  return NextResponse.json({ users });
}
