import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getBankAccountDetails } from "@/lib/payments";

export async function GET() {
  const session = await getSession();
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const bank = await getBankAccountDetails();
  return NextResponse.json({ bank });
}

const schema = z.object({
  bankName: z.string().min(2),
  accountName: z.string().min(2),
  accountNumber: z.string().min(6),
});

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = schema.parse(await req.json());
    await prisma.setting.upsert({
      where: { key: "bank_account" },
      create: {
        key: "bank_account",
        value: body,
        updatedBy: session.sub,
      },
      update: {
        value: body,
        updatedBy: session.sub,
      },
    });
    return NextResponse.json({ ok: true, bank: body });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message || "Invalid input" }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not save settings" }, { status: 500 });
  }
}
