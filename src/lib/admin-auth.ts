import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { getSession } from "./auth";
import { Role } from "@prisma/client";

/**
 * Helper for admin API routes.
 * Accepts either:
 * 1. Valid ADMIN / SUPER_ADMIN session cookie, or
 * 2. Matching x-admin-service-key header (for central admin portal)
 */
export async function requireAdmin() {
  // 1. Service key from central admin portal
  const headerStore = await headers();
  const serviceKey = headerStore.get("x-admin-service-key");
  const expectedKey = process.env.ADMIN_SERVICE_KEY;

  if (serviceKey && expectedKey && serviceKey === expectedKey) {
    return {
      error: null,
      session: {
        sub: "service",
        role: Role.SUPER_ADMIN,
        name: "Central Admin",
      },
    };
  }

  // 2. Normal session cookie
  const session = await getSession();

  if (!session) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      session: null,
    };
  }

  if (session.role !== Role.ADMIN && session.role !== Role.SUPER_ADMIN) {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
      session: null,
    };
  }

  return { error: null, session };
}
