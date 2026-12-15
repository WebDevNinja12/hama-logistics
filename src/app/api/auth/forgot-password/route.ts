import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const schema = z.object({
  email: z.string().email(),
});

/**
 * Password reset request. Always returns a generic success message.
 * Full email delivery requires RESEND_API_KEY (not wired in this stub).
 */
export async function POST(req: NextRequest) {
  try {
    const { email } = schema.parse(await req.json());
    const normalized = email.trim().toLowerCase();

    const user = await prisma.user.findFirst({
      where: { email: normalized },
      select: { id: true, email: true },
    });

    // Do not reveal whether the email exists
    if (user) {
      console.info(`[forgot-password] Reset requested for user ${user.id}`);
      // TODO: create token, send via Resend when RESEND_API_KEY is set
    }

    return NextResponse.json({
      message:
        "If that email is registered with Hama Logistics, you will receive reset instructions shortly.",
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not process request" }, { status: 500 });
  }
}
