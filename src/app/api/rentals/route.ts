import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { calculateRentalTotal, rentalDays } from "@/lib/rentals";

const schema = z.object({
  vehicleId: z.string().min(1),
  pickupLocation: z.string().min(2),
  dropoffLocation: z.string().min(2),
  pickupAt: z.string().min(8),
  dropoffAt: z.string().min(8),
  withDriver: z.boolean().default(false),
  extras: z
    .object({
      gps: z.boolean().optional(),
      childSeat: z.boolean().optional(),
    })
    .optional(),
  licenseUrl: z.string().url().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const body = schema.parse(await req.json());
    const pickupAt = new Date(body.pickupAt);
    const dropoffAt = new Date(body.dropoffAt);
    if (!(dropoffAt > pickupAt)) {
      return NextResponse.json({ error: "Drop-off must be after pick-up" }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.findUnique({ where: { id: body.vehicleId } });
    if (!vehicle || !vehicle.forRent || !vehicle.rentPerDay) {
      return NextResponse.json({ error: "Vehicle not available for rent" }, { status: 404 });
    }

    const conflict = await prisma.rentalBooking.findFirst({
      where: {
        vehicleId: vehicle.id,
        status: { in: ["CONFIRMED", "ACTIVE", "PENDING_PAYMENT", "PAID"] },
        pickupAt: { lt: dropoffAt },
        dropoffAt: { gt: pickupAt },
      },
    });
    if (conflict) {
      return NextResponse.json({ error: "Vehicle not available for those dates" }, { status: 409 });
    }

    const days = rentalDays(pickupAt, dropoffAt);
    const rentPerDay = Number(vehicle.rentPerDay);
    const pricing = calculateRentalTotal({
      rentPerDay,
      days,
      withDriver: body.withDriver,
      extras: body.extras,
    });
    const deposit = vehicle.deposit ? Number(vehicle.deposit) : Math.round(rentPerDay * 2);
    const totalAmount = pricing.total + deposit;

    const booking = await prisma.rentalBooking.create({
      data: {
        userId: session.sub,
        vehicleId: vehicle.id,
        pickupLocation: body.pickupLocation,
        dropoffLocation: body.dropoffLocation,
        pickupAt,
        dropoffAt,
        withDriver: body.withDriver,
        extras: body.extras || {},
        licenseUrl: body.licenseUrl,
        totalAmount,
        depositAmount: deposit,
        status: "PENDING_PAYMENT",
      },
    });

    await prisma.notification.create({
      data: {
        userId: session.sub,
        channel: "in_app",
        title: "Rental booking created",
        body: `Pay ${totalAmount.toLocaleString("en-NG")} NGN (includes deposit) to confirm.`,
      },
    });

    return NextResponse.json(
      {
        booking: {
          id: booking.id,
          status: booking.status,
          totalAmount,
          depositAmount: deposit,
          days,
          pricing,
          pickupAt: booking.pickupAt,
          dropoffAt: booking.dropoffAt,
          vehicle: { id: vehicle.id, make: vehicle.make, model: vehicle.model, year: vehicle.year },
        },
      },
      { status: 201 }
    );
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Booking failed" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const bookings = await prisma.rentalBooking.findMany({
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
      bookings: bookings.map((b) => ({
        id: b.id,
        status: b.status,
        pickupLocation: b.pickupLocation,
        dropoffLocation: b.dropoffLocation,
        pickupAt: b.pickupAt,
        dropoffAt: b.dropoffAt,
        withDriver: b.withDriver,
        totalAmount: Number(b.totalAmount),
        depositAmount: Number(b.depositAmount),
        licenseUrl: b.licenseUrl,
        createdAt: b.createdAt,
        vehicle: {
          id: b.vehicle.id,
          make: b.vehicle.make,
          model: b.vehicle.model,
          year: b.vehicle.year,
          image: b.vehicle.images[0]?.url || null,
        },
      })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not load bookings", bookings: [] }, { status: 500 });
  }
}
