import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { calculateRideAmount, rideRatePerMinuteNgn, rideUnlockFeeNgn } from "@/lib/rides";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const rides = await prisma.ride.findMany({
    where: { userId: session.sub },
    orderBy: { startedAt: "desc" },
    take: 50,
    include: { eBike: { include: { station: true } } },
  });

  return NextResponse.json({
    rates: { unlockFeeNgn: rideUnlockFeeNgn(), perMinuteNgn: rideRatePerMinuteNgn() },
    rides: rides.map((r) => ({
      id: r.id,
      status: r.status,
      startedAt: r.startedAt,
      endedAt: r.endedAt,
      durationMin: r.durationMin,
      amount: r.amount != null ? Number(r.amount) : null,
      bike: { id: r.eBike.id, code: r.eBike.code, battery: r.eBike.battery },
      station: r.eBike.station ? { id: r.eBike.station.id, name: r.eBike.station.name } : null,
    })),
  });
}

const startSchema = z.object({
  eBikeId: z.string().optional(),
  qrCode: z.string().optional(),
  code: z.string().optional(),
  startLat: z.number().optional(),
  startLng: z.number().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Login required" }, { status: 401 });

    const body = startSchema.parse(await req.json());
    if (!body.eBikeId && !body.qrCode && !body.code) {
      return NextResponse.json({ error: "Provide eBikeId, qrCode, or code" }, { status: 400 });
    }

    const active = await prisma.ride.findFirst({ where: { userId: session.sub, status: "ACTIVE" } });
    if (active) {
      return NextResponse.json({ error: "You already have an active ride", rideId: active.id }, { status: 409 });
    }

    const bike = await prisma.eBike.findFirst({
      where: {
        isActive: true,
        isFaulty: false,
        ...(body.eBikeId ? { id: body.eBikeId } : {}),
        ...(body.qrCode ? { qrCode: body.qrCode } : {}),
        ...(body.code ? { code: body.code } : {}),
      },
    });
    if (!bike) return NextResponse.json({ error: "Bike not found or unavailable" }, { status: 404 });
    if (bike.battery < 15) return NextResponse.json({ error: "Bike battery too low" }, { status: 400 });

    const bikeBusy = await prisma.ride.findFirst({ where: { eBikeId: bike.id, status: "ACTIVE" } });
    if (bikeBusy) return NextResponse.json({ error: "Bike is already in use" }, { status: 409 });

    const ride = await prisma.ride.create({
      data: {
        userId: session.sub,
        eBikeId: bike.id,
        startLat: body.startLat ?? null,
        startLng: body.startLng ?? null,
        status: "ACTIVE",
      },
    });

    return NextResponse.json(
      {
        ride: {
          id: ride.id,
          status: ride.status,
          startedAt: ride.startedAt,
          bike: { id: bike.id, code: bike.code, battery: bike.battery },
          rates: { unlockFeeNgn: rideUnlockFeeNgn(), perMinuteNgn: rideRatePerMinuteNgn() },
        },
      },
      { status: 201 }
    );
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Could not start ride" }, { status: 500 });
  }
}

const endSchema = z.object({
  rideId: z.string().min(1),
  endLat: z.number().optional(),
  endLng: z.number().optional(),
  stationId: z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Login required" }, { status: 401 });

    const body = endSchema.parse(await req.json());
    const ride = await prisma.ride.findFirst({
      where: { id: body.rideId, userId: session.sub, status: "ACTIVE" },
      include: { eBike: true },
    });
    if (!ride) return NextResponse.json({ error: "Active ride not found" }, { status: 404 });

    const endedAt = new Date();
    const durationMin = Math.max(1, Math.ceil((endedAt.getTime() - ride.startedAt.getTime()) / 60000));
    const amount = calculateRideAmount(durationMin);

    const result = await prisma.$transaction(async (tx) => {
      let wallet = await tx.wallet.findUnique({ where: { userId: session.sub } });
      if (!wallet) {
        wallet = await tx.wallet.create({ data: { userId: session.sub, balance: 0, currency: "NGN" } });
      }
      const balance = Number(wallet.balance);
      if (balance < amount) throw new Error("INSUFFICIENT_WALLET");

      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: balance - amount },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: "debit",
          amount,
          description: `E-bike ride ${ride.id} (${durationMin} min)`,
          reference: ride.id,
        },
      });

      const updatedRide = await tx.ride.update({
        where: { id: ride.id },
        data: {
          status: "COMPLETED",
          endedAt,
          durationMin,
          amount,
          endLat: body.endLat ?? null,
          endLng: body.endLng ?? null,
        },
      });

      if (body.stationId) {
        await tx.eBike.update({ where: { id: ride.eBikeId }, data: { stationId: body.stationId } });
      }

      await tx.notification.create({
        data: {
          userId: session.sub,
          channel: "in_app",
          title: "Ride completed",
          body: `₦${amount.toLocaleString("en-NG")} deducted for ${durationMin} min ride.`,
        },
      });

      return { ride: updatedRide, balance: Number(updatedWallet.balance) };
    });

    return NextResponse.json({
      ride: {
        id: result.ride.id,
        status: result.ride.status,
        durationMin: result.ride.durationMin,
        amount: Number(result.ride.amount),
        endedAt: result.ride.endedAt,
      },
      walletBalance: result.balance,
    });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.errors[0]?.message }, { status: 400 });
    if (e instanceof Error && e.message === "INSUFFICIENT_WALLET") {
      return NextResponse.json(
        { error: "Insufficient wallet balance. Top up before ending the ride.", code: "INSUFFICIENT_WALLET" },
        { status: 402 }
      );
    }
    console.error(e);
    return NextResponse.json({ error: "Could not end ride" }, { status: 500 });
  }
}
