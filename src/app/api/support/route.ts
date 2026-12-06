import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const tickets = await prisma.supportTicket.findMany({
    where: { userId: session.sub },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ tickets });
}

const schema = z.object({
  subject: z.string().min(3),
  message: z.string().min(10),
  category: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }

    const body = schema.parse(await req.json());
    const message = body.category ? `[${body.category}] ${body.message}` : body.message;

    const ticket = await prisma.supportTicket.create({
      data: {
        userId: session.sub,
        subject: body.subject,
        message,
        status: "open",
      },
    });
    await prisma.notification.create({
      data: {
        userId: session.sub,
        channel: "in_app",
        title: "Support ticket opened",
        body: `We received: ${body.subject}`,
      },
    });
    return NextResponse.json({ ticket }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not create ticket" }, { status: 500 });
  }
}
