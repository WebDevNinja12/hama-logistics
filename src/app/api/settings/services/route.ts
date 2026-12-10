import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { DEFAULT_SERVICES, type ServicesConfig } from "@/lib/services-config";

export async function GET() {
  try {
    const row = await prisma.setting.findUnique({ where: { key: "services_enabled" } });
    const value = (row?.value as ServicesConfig | null) || DEFAULT_SERVICES;
    return NextResponse.json({ services: { ...DEFAULT_SERVICES, ...value } });
  } catch {
    return NextResponse.json({ services: DEFAULT_SERVICES });
  }
}
