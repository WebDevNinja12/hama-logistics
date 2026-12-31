import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * GET /api/health — process up
 * GET /api/health?db=1 — also ping Postgres (503 if down)
 */
export async function GET(req: NextRequest) {
  const checkDb = req.nextUrl.searchParams.get("db") === "1";
  const body: {
    ok: boolean;
    service: string;
    ts: number;
    db?: "ok" | "error" | "skipped";
    dbMs?: number;
  } = {
    ok: true,
    service: "hama-logistics",
    ts: Date.now(),
    db: "skipped",
  };

  if (checkDb) {
    const t0 = Date.now();
    try {
      await prisma.$queryRaw`SELECT 1`;
      body.db = "ok";
      body.dbMs = Date.now() - t0;
    } catch (e) {
      console.error("[health] db", e instanceof Error ? e.message : e);
      body.ok = false;
      body.db = "error";
      body.dbMs = Date.now() - t0;
      return NextResponse.json(body, {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }
  }

  return NextResponse.json(body, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
