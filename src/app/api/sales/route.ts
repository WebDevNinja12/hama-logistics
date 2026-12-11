import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { isHighValueCategory, suggestedDeposit } from "@/lib/sales";

const schema = z.object({
  vehicleId: z.string().min(1),
  mode: z.enum(["FULL", "DEPOSIT", "INSTALLMENT"]),
  installmentMonths: z.number().int().min(2).max(36).optional(),
  depositAmount: z.number().positive().optional(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }

    const body = schema.parse(await req.json());
    const vehicle = await prisma.vehicle.findUnique({ where: { id: body.vehicleId } });
    if (!vehicle || !vehicle.forSale) {
      return NextResponse.json({ error: "Vehicle not available for sale" }, { status: 404 });
    }
    if (vehicle.status !== "AVAILABLE") {
      return NextResponse.json({ error: "Vehicle is not available" }, { status: 400 });
    }
    if (isHighValueCategory(vehicle.category)) {
      return NextResponse.json(
        { error: "High-value assets require a quote / inspection request, not instant purchase" },
        { status: 400 }
      );
    }

    const total = Number(vehicle.price);
    const deposit =
      body.depositAmount ?? suggestedDeposit(total, vehicle.deposit ? Number(vehicle.deposit) : null);

    if (body.mode === "DEPOSIT" && deposit >= total) {
      return NextResponse.json({ error: "Deposit must be less than full price" }, { status: 400 });
    }

    const isInstallment = body.mode === "INSTALLMENT";

    const order = await prisma.$transaction(async (tx) => {
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { status: "RESERVED" },
      });
      return tx.saleOrder.create({
        data: {
          userId: session.sub,
          vehicleId: vehicle.id,
          totalAmount: total,
          depositAmount: body.mode === "FULL" ? total : deposit,
          isInstallment,
          status: "PENDING_PAYMENT",
          notes: body.notes,
        },
      });
    });

    return NextResponse.json(
      {
        order: {
          id: order.id,
          status: order.status,
          totalAmount: Number(order.totalAmount),
          depositAmount: order.depositAmount != null ? Number(order.depositAmount) : null,
          isInstallment: order.isInstallment,
          amountDue: body.mode === "FULL" ? total : deposit,
          vehicleId: vehicle.id,
        },
      },
      { status: 201 }
    );
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not create sale order" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const orders = await prisma.saleOrder.findMany({
      where: { userId: session.sub },
      orderBy: { createdAt: "desc" },
      include: {
        vehicle: {
          select: {
            id: true,
            make: true,
            model: true,
            year: true,
            images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } },
          },
        },
      },
    });
    return NextResponse.json({
      orders: orders.map((o) => ({
        id: o.id,
        status: o.status,
        totalAmount: Number(o.totalAmount),
        depositAmount: o.depositAmount != null ? Number(o.depositAmount) : null,
        isInstallment: o.isInstallment,
        createdAt: o.createdAt,
        vehicle: {
          id: o.vehicle.id,
          make: o.vehicle.make,
          model: o.vehicle.model,
          year: o.vehicle.year,
          image: o.vehicle.images[0]?.url || null,
        },
      })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not load orders", orders: [] }, { status: 500 });
  }
}
