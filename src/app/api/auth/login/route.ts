import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyPassword, signToken, setSessionCookie } from "@/lib/auth";

const schema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(1),
  panel: z.enum(["admin", "customer"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { identifier, password, panel } = schema.parse(body);

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { phone: identifier }],
        isActive: true,
      },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    if (panel === "admin" && user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "This portal is for staff only. Use the customer sign-in page." },
        { status: 403 }
      );
    }

    const token = signToken({
      sub: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      name: `${user.firstName} ${user.lastName}`,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
