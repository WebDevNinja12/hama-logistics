import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { DEFAULT_ENABLED_SERVICES, normalizeEnabledServices, SERVICE_MODULES } from "@/lib/services-catalog";

export async function GET() {
  try {
    const row = await prisma.setting.findUnique({ where: { key: "enabled_services" } });
    const enabled = normalizeEnabledServices(row?.value ?? DEFAULT_ENABLED_SERVICES);
    return NextResponse.json({
      enabled,
      modules: SERVICE_MODULES.map((m) => ({ ...m, enabled: enabled[m.id] })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({
      enabled: DEFAULT_ENABLED_SERVICES,
      modules: SERVICE_MODULES.map((m) => ({ ...m, enabled: true })),
    });
  }
}
