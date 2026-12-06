import { NextResponse } from "next/server";
import { getSession } from "./auth";
import { Role } from "@prisma/client";

/**
 * Helper for admin API routes.
 * Returns the session if the user is ADMIN or SUPER_ADMIN,
 * otherwise returns a NextResponse error.
 */
export async function requireAdmin() {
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
