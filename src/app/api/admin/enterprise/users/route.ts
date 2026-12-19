import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function okKey(req: NextRequest) {
  const key = req.headers.get("x-admin-service-key") || "";
  return !!process.env.ADMIN_SERVICE_KEY && key === process.env.ADMIN_SERVICE_KEY;
}

/** List logistics admin/staff accounts for company-admin directory */
export async function GET(req: NextRequest) {
  if (!okKey(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Prefer real admin table when present; otherwise surface env admin only
  const email = process.env.ADMIN_EMAIL || process.env.LOGISTICS_ADMIN_EMAIL || "";
  const users = email
    ? [
        {
          email,
          name: "Logistics Admin",
          role: "ADMIN",
          isActive: true,
          status: "ACTIVE",
        },
      ]
    : [];

  return NextResponse.json({
    users,
    note: "Extend this route to query your real Admin/User model when available",
  });
}
