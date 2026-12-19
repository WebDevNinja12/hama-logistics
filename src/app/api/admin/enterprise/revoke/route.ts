import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function okKey(req: NextRequest) {
  const key = req.headers.get("x-admin-service-key") || "";
  return !!process.env.ADMIN_SERVICE_KEY && key === process.env.ADMIN_SERVICE_KEY;
}

export async function POST(req: NextRequest) {
  if (!okKey(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { email?: string; action?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email = String(body.email || "").toLowerCase().trim();
  const action = String(body.action || "REVOKE").toUpperCase();

  // Hook: mark admin inactive in your DB here
  console.info("[enterprise-revoke]", action, email);

  return NextResponse.json({
    ok: true,
    message: `${action} accepted for ${email} (wire DB disable in production)`,
  });
}
