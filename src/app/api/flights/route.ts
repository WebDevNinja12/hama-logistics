import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { searchFlights } from "@/lib/flights";
import { generateRef } from "@/lib/utils";

const passengerSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  dateOfBirth: z.string().optional(),
  passportNumber: z.string().optional(),
});

const createSchema = z.object({
  offerId: z.string().optional(),
  tripType: z.enum(["one_way", "round_trip"]).default("one_way"),
  origin: z.string().min(2),
  destination: z.string().min(2),
  departDate: z.string().min(8),
  returnDate: z.string().optional(),
  cabinClass: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"]).default("ECONOMY"),
  airline: z.string().optional(),
  flightNumber: z.string().optional(),
  totalAmount: z.number().positive().optional(),
  passengers: z.array(passengerSchema).min(1).max(9),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const bookings = await prisma.flightBooking.findMany({
    where: { userId: session.sub },
    orderBy: { createdAt: "desc" },
    include: { passengers: true, payments: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

  return NextResponse.json({
    bookings: bookings.map((b) => ({
      id: b.id,
      tripType: b.tripType,
      origin: b.origin,
      destination: b.destination,
      departDate: b.departDate,
      returnDate: b.returnDate,
      cabinClass: b.cabinClass,
      airline: b.airline,
      flightNumber: b.flightNumber,
      totalAmount: Number(b.totalAmount),
      status: b.status,
      eticketUrl: b.eticketUrl,
      qrCode: b.qrCode,
      passengers: b.passengers,
      latestPayment: b.payments[0]
        ? {
            id: b.payments[0].id,
            status: b.payments[0].status,
            reference: b.payments[0].reference,
          }
        : null,
      createdAt: b.createdAt,
    })),
  });
}

/** Create a flight booking request (PENDING_PAYMENT). Customer then pays via bank transfer. */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }

    const body = createSchema.parse(await req.json());

    let airline = body.airline;
    let flightNumber = body.flightNumber;
    let totalAmount = body.totalAmount;

    if (body.offerId || totalAmount == null) {
      const offers = await searchFlights({
        origin: body.origin,
        destination: body.destination,
        departDate: body.departDate,
        returnDate: body.returnDate,
        adults: body.passengers.length,
        cabinClass: body.cabinClass,
      });
      const offer =
        (body.offerId && offers.find((o) => o.id === body.offerId)) || offers[0];
      if (!offer) {
        return NextResponse.json({ error: "No flight offers available" }, { status: 404 });
      }
      airline = airline || offer.airline;
      flightNumber = flightNumber || offer.flightNumber;
      totalAmount = totalAmount ?? offer.priceNgn * body.passengers.length;
    }

    const booking = await prisma.flightBooking.create({
      data: {
        userId: session.sub,
        tripType: body.tripType,
        origin: body.origin.toUpperCase(),
        destination: body.destination.toUpperCase(),
        departDate: new Date(body.departDate),
        returnDate: body.returnDate ? new Date(body.returnDate) : null,
        cabinClass: body.cabinClass,
        airline: airline || null,
        flightNumber: flightNumber || null,
        totalAmount: totalAmount!,
        status: "PENDING_PAYMENT",
        qrCode: generateRef("FLT"),
        passengers: {
          create: body.passengers.map((p) => ({
            firstName: p.firstName,
            lastName: p.lastName,
            dateOfBirth: p.dateOfBirth ? new Date(p.dateOfBirth) : null,
            passportNumber: p.passportNumber || null,
          })),
        },
      },
      include: { passengers: true },
    });

    await prisma.notification.create({
      data: {
        userId: session.sub,
        channel: "in_app",
        title: "Flight request created",
        body: `Pay ₦${Number(totalAmount).toLocaleString("en-NG")} for ${body.origin} → ${body.destination} to confirm your booking.`,
      },
    });

    return NextResponse.json(
      {
        booking: {
          id: booking.id,
          status: booking.status,
          totalAmount: Number(booking.totalAmount),
          origin: booking.origin,
          destination: booking.destination,
          departDate: booking.departDate,
          passengers: booking.passengers,
          qrCode: booking.qrCode,
        },
      },
      { status: 201 }
    );
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "Could not create flight booking" }, { status: 500 });
  }
}
