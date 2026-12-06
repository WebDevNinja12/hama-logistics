"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";
import BankTransferCheckout from "@/components/payments/BankTransferCheckout";

type Booking = {
  id: string; origin: string; destination: string; departDate: string;
  cabinClass: string; airline: string | null; flightNumber: string | null;
  totalAmount: number; status: string;
};
type Offer = {
  id: string; airline: string; flightNumber: string; origin: string; destination: string;
  departAt: string; cabinClass: string; priceNgn: number;
};

export default function FlightsDashboardPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [searching, setSearching] = useState(false);
  const [payId, setPayId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [origin, setOrigin] = useState("LOS");
  const [destination, setDestination] = useState("ABV");
  const [departDate, setDepartDate] = useState("");
  const [cabinClass, setCabinClass] = useState("ECONOMY");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [booking, setBooking] = useState(false);

  async function load() {
    const res = await fetch("/api/flights");
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Could not load flights"); return; }
    setBookings(data.bookings || []);
  }
  useEffect(() => { load(); }, []);

  async function search() {
    setSearching(true); setError("");
    try {
      const q = new URLSearchParams({
        origin, destination,
        departDate: departDate || new Date().toISOString().slice(0, 10),
        cabinClass,
      });
      const res = await fetch(`/api/flights/search?${q}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed");
      setOffers(data.offers || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
    } finally { setSearching(false); }
  }

  async function bookOffer(offer: Offer) {
    if (!firstName.trim() || !lastName.trim()) {
      setError("Enter passenger first and last name");
      return;
    }
    setBooking(true); setError("");
    try {
      const res = await fetch("/api/flights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId: offer.id, origin: offer.origin, destination: offer.destination,
          departDate: offer.departAt.slice(0, 10), cabinClass: offer.cabinClass,
          airline: offer.airline, flightNumber: offer.flightNumber, totalAmount: offer.priceNgn,
          passengers: [{ firstName, lastName }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Booking failed");
      setPayId(data.booking.id);
      setPayAmount(data.booking.totalAmount);
      setShowSearch(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Booking failed");
    } finally { setBooking(false); }
  }

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Flights</h1>
          <p className="text-sm text-slate-500">Search, book and pay by bank transfer</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-primary btn-sm" onClick={() => setShowSearch((v) => !v)}>
            {showSearch ? "Hide search" : "Search flights"}
          </button>
          <Link href="/dashboard" className="btn-ghost btn-sm">Dashboard</Link>
        </div>
      </div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {showSearch && (
        <div className="card mb-6 space-y-4 p-4 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div><label className="label">From</label><input className="input" value={origin} onChange={(e) => setOrigin(e.target.value)} /></div>
            <div><label className="label">To</label><input className="input" value={destination} onChange={(e) => setDestination(e.target.value)} /></div>
            <div><label className="label">Depart</label><input type="date" className="input" value={departDate} onChange={(e) => setDepartDate(e.target.value)} /></div>
            <div>
              <label className="label">Cabin</label>
              <select className="input" value={cabinClass} onChange={(e) => setCabinClass(e.target.value)}>
                <option value="ECONOMY">Economy</option>
                <option value="BUSINESS">Business</option>
                <option value="FIRST">First</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">First name</label><input className="input" value={firstName} onChange={(e) => setFirstName(e.target.value)} /></div>
            <div><label className="label">Last name</label><input className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} /></div>
          </div>
          <button type="button" className="btn-primary" onClick={search} disabled={searching}>{searching ? "Searching…" : "Search"}</button>
          <div className="space-y-2">
            {offers.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
                <div>
                  <p className="font-semibold text-brand-900">{o.airline} {o.flightNumber}</p>
                  <p className="text-sm text-slate-600">{o.origin} → {o.destination} · {formatDate(o.departAt)}</p>
                  <p className="text-sm font-medium">{formatNaira(o.priceNgn)}</p>
                </div>
                <button type="button" className="btn-primary btn-sm" disabled={booking} onClick={() => bookOffer(o)}>Book</button>
              </div>
            ))}
          </div>
        </div>
      )}
      {payId && (
        <div className="mb-6 max-w-lg">
          <BankTransferCheckout amountNgn={payAmount} description="Flight booking" flightBookingId={payId} allowWallet onComplete={() => { setPayId(null); load(); }} />
        </div>
      )}
      <div className="space-y-3">
        {bookings.map((b) => (
          <div key={b.id} className="card flex flex-wrap items-start justify-between gap-3 p-4">
            <div>
              <p className="font-semibold text-brand-900">{b.origin} → {b.destination}</p>
              <p className="text-sm text-slate-600">{formatDate(b.departDate)}{b.airline ? ` · ${b.airline}` : ""}</p>
              <p className="text-xs text-slate-500">{b.cabinClass} · {b.status.replace(/_/g, " ")}</p>
              <p className="mt-1 font-medium">{formatNaira(b.totalAmount)}</p>
            </div>
            {b.status === "PENDING_PAYMENT" && (
              <button type="button" className="btn-primary btn-sm" onClick={() => { setPayId(b.id); setPayAmount(b.totalAmount); }}>Pay now</button>
            )}
          </div>
        ))}
        {bookings.length === 0 && !error && <p className="card p-8 text-center text-slate-500">No flight bookings yet</p>}
      </div>
    </div>
  );
}
