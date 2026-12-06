"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";
import BankTransferCheckout from "@/components/payments/BankTransferCheckout";

type Booking = { id: string; origin: string; destination: string; departDate: string; cabinClass: string; airline: string | null; flightNumber: string | null; totalAmount: number; status: string; eticketUrl: string | null };

export default function DashboardFlightsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState("");
  const [payId, setPayId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  useEffect(() => { fetch("/api/flights").then((r) => r.json()).then((d) => { if (d.error) setError(d.error); else setBookings(d.bookings || []); }).catch(() => setError("Failed")); }, []);
  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h1 className="section-title">My flights</h1></div><Link href="/flights" className="btn-primary btn-sm">Book a flight</Link></div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {payId && <div className="mb-6"><BankTransferCheckout amountNgn={payAmount} description="Flight booking" flightBookingId={payId} /></div>}
      <div className="space-y-3">{bookings.map((b) => (<div key={b.id} className="card p-4 flex flex-wrap justify-between gap-2"><div><p className="font-semibold">{b.origin} → {b.destination}</p><p className="text-sm text-slate-600">{b.airline || "Airline TBD"} · {b.status}</p><p className="text-xs text-slate-400">{formatDate(b.departDate)}</p></div><div className="text-right"><p className="font-bold">{formatNaira(b.totalAmount)}</p>{(b.status === "PENDING_PAYMENT" || b.status === "PENDING") && <button type="button" className="btn-primary btn-sm mt-2" onClick={() => { setPayId(b.id); setPayAmount(b.totalAmount); }}>Pay now</button>}</div></div>))}</div>
      {bookings.length === 0 && !error && <p className="card p-6 text-center text-sm text-slate-500">No flight bookings yet.</p>}
    </div>
  );
}
