"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatNaira, formatDate } from "@/lib/utils";
import PageBanner from "@/components/layout/PageBanner";
import BankTransferCheckout from "@/components/payments/BankTransferCheckout";

type Offer = {
  id: string;
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departAt: string;
  arriveAt: string;
  cabinClass: string;
  priceNgn: number;
  durationMin: number;
};

export default function PublicFlightsPage() {
  const router = useRouter();
  const [origin, setOrigin] = useState("LOS");
  const [destination, setDestination] = useState("ABV");
  const [departDate, setDepartDate] = useState("");
  const [cabinClass, setCabinClass] = useState("ECONOMY");
  const [adults, setAdults] = useState(1);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [passengerName, setPassengerName] = useState({ firstName: "", lastName: "" });

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBookingId(null);
    setLoading(true);
    try {
      const q = new URLSearchParams({ origin, destination, departDate, cabinClass, adults: String(adults) });
      const res = await fetch("/api/flights/search?" + q.toString());
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed");
      setOffers(data.offers || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
      setOffers([]);
    } finally {
      setLoading(false);
    }
  }

  async function book(offer: Offer) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/flights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId: offer.id,
          origin: offer.origin,
          destination: offer.destination,
          departDate: offer.departAt.slice(0, 10),
          cabinClass: offer.cabinClass,
          airline: offer.airline,
          flightNumber: offer.flightNumber,
          totalAmount: offer.priceNgn * adults,
          passengers: Array.from({ length: adults }, () => ({
            firstName: passengerName.firstName || "Passenger",
            lastName: passengerName.lastName || "One",
          })),
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        router.push("/login?next=" + encodeURIComponent("/flights"));
        return;
      }
      if (!res.ok) throw new Error(data.error || "Booking failed");
      setBookingId(data.booking.id);
      setPayAmount(data.booking.totalAmount);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageBanner title="Flights" subtitle="Search domestic routes and pay by bank transfer" breadcrumbs={[{ label: "Services", href: "/services" }, { label: "Flights" }]} />
      <div className="container-app py-10">
        <form onSubmit={search} className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-6">
          <div><label className="label">From</label><input className="input" value={origin} onChange={(e) => setOrigin(e.target.value.toUpperCase())} required /></div>
          <div><label className="label">To</label><input className="input" value={destination} onChange={(e) => setDestination(e.target.value.toUpperCase())} required /></div>
          <div><label className="label">Depart</label><input type="date" className="input" value={departDate} onChange={(e) => setDepartDate(e.target.value)} required /></div>
          <div><label className="label">Cabin</label><select className="input" value={cabinClass} onChange={(e) => setCabinClass(e.target.value)}><option value="ECONOMY">Economy</option><option value="BUSINESS">Business</option><option value="FIRST">First</option></select></div>
          <div><label className="label">Passengers</label><input type="number" min={1} max={9} className="input" value={adults} onChange={(e) => setAdults(Number(e.target.value) || 1)} /></div>
          <div className="flex items-end"><button type="submit" className="btn-primary w-full" disabled={loading}>{loading ? "Searching..." : "Search"}</button></div>
        </form>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label className="label">First name</label><input className="input" value={passengerName.firstName} onChange={(e) => setPassengerName((p) => ({ ...p, firstName: e.target.value }))} /></div>
          <div><label className="label">Last name</label><input className="input" value={passengerName.lastName} onChange={(e) => setPassengerName((p) => ({ ...p, lastName: e.target.value }))} /></div>
        </div>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        {bookingId && (<div className="mt-8"><h2 className="mb-3 text-lg font-semibold">Complete payment</h2><BankTransferCheckout amountNgn={payAmount} description="Flight booking" flightBookingId={bookingId} /><p className="mt-3 text-sm text-slate-500">Manage in <Link href="/dashboard/flights" className="text-brand-600 underline">My flights</Link></p></div>)}
        <div className="mt-8 space-y-3">{offers.map((o) => (<div key={o.id} className="card flex flex-wrap items-center justify-between gap-4 p-4"><div><p className="font-semibold">{o.airline} · {o.flightNumber}</p><p className="text-sm text-slate-600">{o.origin} → {o.destination}</p><p className="text-xs text-slate-400">{formatDate(o.departAt)} · {o.cabinClass}</p></div><div className="text-right"><p className="font-bold">{formatNaira(o.priceNgn * adults)}</p><button type="button" className="btn-primary btn-sm mt-2" onClick={() => book(o)} disabled={loading}>Book</button></div></div>))}</div>
      </div>
    </>
  );
}
