import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import prisma from "@/lib/prisma";
import { setSessionCookie, signToken } from "@/lib/auth";
import { Role } from "@prisma/client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function safeEqual(a: string, b: string) {
  try {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        Pragma: "no-cache",
      },
    }
  );
}

/**
 * Central portal SSO → Logistics admin session → /admin
 * Query: exp, nonce, sig = HMAC(exp.nonce)  (legacy: HMAC(exp))
 */
export async function GET(req: NextRequest) {
  const secret = process.env.ADMIN_SERVICE_KEY;
  if (!secret) {
    return jsonError("ADMIN_SERVICE_KEY not configured on Logistics", 500);
  }

  const sp = req.nextUrl.searchParams;
  const exp = sp.get("exp") || "";
  const nonce = sp.get("nonce") || "";
  const sig = sp.get("sig") || "";

  if (!exp || !sig) {
    return jsonError("Missing token — open Logistics again from the portal", 401);
  }

  const expNum = Number(exp);
  if (!Number.isFinite(expNum)) {
    return jsonError("Invalid token", 401);
  }

  if (Date.now() > expNum + 2 * 60 * 1000) {
    return jsonError("Token expired — click Open Logistics admin again from the portal", 401);
  }

  const payload = nonce ? `${exp}.${nonce}` : exp;
  const expected = sign(payload, secret);
  if (!safeEqual(expected, sig)) {
    const legacy = sign(exp, secret);
    if (!safeEqual(legacy, sig)) {
      return jsonError(
        "Invalid signature — ADMIN_SERVICE_KEY on portal and Logistics must be identical",
        401
      );
    }
  }

  let admin = await prisma.user.findFirst({
    where: {
      isActive: true,
      role: { in: [Role.ADMIN, Role.SUPER_ADMIN] },
    },
    orderBy: { createdAt: "asc" },
  });

  if (!admin) {
    const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if (email) {
      admin = await prisma.user.findFirst({
        where: { email, isActive: true },
      });
    }
  }

  if (!admin || (admin.role !== Role.ADMIN && admin.role !== Role.SUPER_ADMIN)) {
    return jsonError(
      "No admin user in Logistics database. Create an ADMIN user or set ADMIN_EMAIL.",
      500
    );
  }

  const token = signToken({
    sub: admin.id,
    email: admin.email,
    phone: admin.phone,
    role: admin.role,
    name: `${admin.firstName} ${admin.lastName}`,
  });
  await setSessionCookie(token);

  const res = NextResponse.redirect(new URL("/admin", req.nextUrl.origin));
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  return res;
}
