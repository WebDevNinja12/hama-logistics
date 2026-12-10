import { NextResponse } from "next/server";
import { getServiceFlags, SERVICE_LABELS } from "@/lib/services";

export async function GET() {
  const flags = await getServiceFlags();
  return NextResponse.json({ services: flags, labels: SERVICE_LABELS });
}
