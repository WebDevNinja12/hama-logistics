import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  DEFAULT_ENABLED_SERVICES,
  normalizeEnabledServices,
  SERVICE_MODULES,
  type ServiceId,
} from "@/lib/services-catalog";

async function requireAdmin() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) return null;
  return session;
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const row = await prisma.setting.findUnique({ where: { key: "enabled_services" } });
    const enabled = normalizeEnabledServices(row?.value ?? DEFAULT_ENABLED_SERVICES);
    return NextResponse.json({
      enabled,
      modules: SERVICE_MODULES.map((m) => ({ ...m, enabled: enabled[m.id] })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not load services" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const body = await req.json();
    const enabled = normalizeEnabledServices(body.enabled ?? body);
    const clean: Record<string, boolean> = {};
    for (const m of SERVICE_MODULES) {
      clean[m.id] = Boolean(enabled[m.id as ServiceId]);
    }
    await prisma.setting.upsert({
      where: { key: "enabled_services" },
      create: { key: "enabled_services", value: clean, updatedBy: session.sub },
      update: { value: clean, updatedBy: session.sub },
    });
    return NextResponse.json({ ok: true, enabled: clean });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not save services" }, { status: 500 });
  }
}
