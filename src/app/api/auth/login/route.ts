import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyPassword, signToken, setSessionCookie } from "@/lib/auth";
import {
  checkRateLimit,
  recordAuthFailure,
  clearAuthFailures,
} from "@/lib/rate-limit";

const schema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(1),
  panel: z.enum(["admin", "customer"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { identifier, password, panel } = schema.parse(body);

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const limitKey = `${ip}:${identifier.toLowerCase()}`;

    const rl = checkRateLimit("login", limitKey);
    if (!rl.ok) {
      return NextResponse.json(
        {
          error: `Too many attempts. Try again in ${rl.retryAfterSec} seconds.`,
        },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec || 900) } }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { phone: identifier }],
        isActive: true,
      },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      const fail = recordAuthFailure("login", limitKey);
      if (fail.locked) {
        return NextResponse.json(
          {
            error: `Account temporarily locked. Try again in ${fail.retryAfterSec} seconds.`,
          },
          { status: 429 }
        );
      }
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    if (panel === "admin" && user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        {
          error:
            "This portal is for staff only. Use the customer sign-in page.",
        },
        { status: 403 }
      );
    }

    clearAuthFailures("login", limitKey);

    const adminSession =
      panel === "admin" ||
      user.role === "ADMIN" ||
      user.role === "SUPER_ADMIN";

    const token = signToken(
      {
        sub: user.id,
        email: user.email,
        phone: user.phone,
        role: user.role,
        name: `${user.firstName} ${user.lastName}`,
      },
      { adminSession: Boolean(adminSession && panel === "admin") }
    );
    await setSessionCookie(token, {
      adminSession: Boolean(adminSession && panel === "admin"),
    });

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
    const msg =
      e instanceof Error && /JWT_SECRET/.test(e.message)
        ? "Server auth misconfigured"
        : "Login failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
