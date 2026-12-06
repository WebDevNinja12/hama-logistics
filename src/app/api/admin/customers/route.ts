import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { Role } from "@prisma/client";

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const take = Math.min(Number(searchParams.get("limit")) || 50, 100);
    const skip = Number(searchParams.get("skip")) || 0;
    const search = searchParams.get("search") || undefined;

    const where: any = {
      role: Role.CUSTOMER,
    };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }

    const [customers, total] = await Promise.all([
      prisma.user.findMany({
        where,
        take,
        skip,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          isActive: true,
          createdAt: true,
          wallet: {
            select: { balance: true, currency: true },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return NextResponse.json({ customers, total });
  } catch (err) {
    console.error("Admin customers error:", err);
    return NextResponse.json({ error: "Failed to load customers" }, { status: 500 });
  }
}
