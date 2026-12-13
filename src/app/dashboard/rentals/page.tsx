"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";
import BankTransferCheckout from "@/components/payments/BankTransferCheckout";

type Booking = {
  id: string;
  status: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupAt: string;
  dropoffAt: string;
  withDriver: boolean;
  totalAmount: number;
  depositAmount: number;
  vehicle: {
    id: string;
    make: string;
    model: string;
    year: number;
    image: string | null;
  };
};

export default function MyRentalsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState("");
  const [payId, setPayId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);

  async function load() {
    const res = await fetch("/api/rentals");
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed");
      return;
    }
    setBookings(data.bookings || []);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">My rentals</h1>
        <div className="flex gap-2">
          <Link href="/rentals" className="btn-primary btn-sm">
            New rental
          </Link>
          <Link href="/dashboard" className="btn-ghost btn-sm">
            ← Dashboard
          </Link>
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {payId && (
        <div className="mb-6 max-w-lg">
          <BankTransferCheckout
            amountNgn={payAmount}
            description="Car rental payment"
            rentalBookingId={payId}
            allowWallet
            onComplete={() => {
              setPayId(null);
              load();
            }}
          />
        </div>
      )}
      <div className="space-y-3">
        {bookings.map((b) => (
          <div key={b.id} className="card flex flex-wrap gap-4 p-4">
            {b.vehicle.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.vehicle.image} alt="" className="h-20 w-28 rounded-lg object-cover" />
            )}
            <div className="flex-1">
              <p className="font-semibold text-brand-900">
                {b.vehicle.year} {b.vehicle.make} {b.vehicle.model}
              </p>
              <p className="text-sm text-slate-600">
                {formatDate(b.pickupAt)} → {formatDate(b.dropoffAt)}
              </p>
              <p className="text-xs text-slate-500">
                {b.pickupLocation}
                {b.withDriver ? " · with driver" : ""} · {b.status.replace(/_/g, " ")}
              </p>
              <p className="mt-1 font-medium">{formatNaira(b.totalAmount)}</p>
            </div>
            {b.status === "PENDING_PAYMENT" && (
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => {
                  setPayId(b.id);
                  setPayAmount(b.totalAmount);
                }}
              >
                Pay now
              </button>
            )}
          </div>
        ))}
        {bookings.length === 0 && !error && (
          <p className="card p-8 text-center text-slate-500">No rental bookings yet</p>
        )}
      </div>
    </div>
  );
}
