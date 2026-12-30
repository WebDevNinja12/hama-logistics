import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { assertAdminServiceKey, signToken, setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!assertAdminServiceKey(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { userId } = z.object({ userId: z.string().min(1) }).parse(await req.json());
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isActive) {
      return NextResponse.json({ error: "User not found or inactive" }, { status: 404 });
    }

    const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
    const token = signToken(
      {
        sub: user.id,
        email: user.email,
        phone: user.phone,
        role: user.role,
        name: `${user.firstName} ${user.lastName}`,
      },
      { adminSession: isAdmin }
    );
    await setSessionCookie(token, { adminSession: isAdmin });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "ENTERPRISE_SSO",
        entity: "User",
        entityId: user.id,
      },
    });

    return NextResponse.json({
      ok: true,
      redirect: isAdmin ? "/admin" : "/dashboard",
      user: {
        id: user.id,
        role: user.role,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "SSO failed" }, { status: 500 });
  }
}
