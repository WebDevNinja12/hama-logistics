"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Package, MapPin, Clock } from "lucide-react";
import PageBanner from "@/components/layout/PageBanner";
import { formatDate, formatNaira } from "@/lib/utils";

type Event = { status: string; note?: string | null; location?: string | null; createdAt: string };
type Shipment = {
  trackingNumber: string;
  status: string;
  pickupAddress?: string;
  deliveryAddress?: string;
  estimatedPrice?: number;
  finalPrice?: number | null;
  createdAt?: string;
  events?: Event[];
};

export default function TrackPage() {
  const [number, setNumber] = useState("");
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setShipment(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/shipments/track?number=${encodeURIComponent(number.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Shipment not found");
      setShipment(data.shipment || data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tracking unavailable");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageBanner
        title="Track shipment"
        subtitle="Enter your Hama tracking number for live status"
        crumbs={[{ label: "Track" }]}
        tone="accent"
      />
      <div className="container-app py-12">
        <form onSubmit={onSubmit} className="card mx-auto flex max-w-xl flex-col gap-3 p-5 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="label" htmlFor="tracking">Tracking number</label>
            <input
              id="tracking"
              className="input"
              placeholder="e.g. HL26…"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn-primary shrink-0" disabled={loading}>
            <Search className="h-4 w-4" aria-hidden />
            {loading ? "Searching..." : "Track"}
          </button>
        </form>

        {error && <p className="mx-auto mt-4 max-w-xl text-center text-sm text-red-600">{error}</p>}

        {shipment && (
          <div className="mx-auto mt-8 max-w-xl space-y-4">
            <div className="card p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Package className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <p className="font-mono text-xs font-semibold text-brand-700">{shipment.trackingNumber}</p>
                  <p className="mt-0.5 text-lg font-bold text-brand-900">{shipment.status.replace(/_/g, " ")}</p>
                  {shipment.createdAt && (
                    <p className="text-xs text-slate-400">Created {formatDate(shipment.createdAt)}</p>
                  )}
                </div>
              </div>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                {shipment.pickupAddress && (
                  <div className="flex gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden />
                    <div>
                      <p className="text-xs uppercase text-slate-500">Pickup</p>
                      <p className="text-slate-700">{shipment.pickupAddress}</p>
                    </div>
                  </div>
                )}
                {shipment.deliveryAddress && (
                  <div className="flex gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden />
                    <div>
                      <p className="text-xs uppercase text-slate-500">Delivery</p>
                      <p className="text-slate-700">{shipment.deliveryAddress}</p>
                    </div>
                  </div>
                )}
              </div>
              {(shipment.finalPrice != null || shipment.estimatedPrice != null) && (
                <p className="mt-3 text-sm text-slate-600">
                  Amount: <strong>{formatNaira(Number(shipment.finalPrice ?? shipment.estimatedPrice))}</strong>
                </p>
              )}
            </div>

            {shipment.events && shipment.events.length > 0 && (
              <div className="card p-5">
                <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-brand-900">
                  <Clock className="h-4 w-4" aria-hidden /> Timeline
                </h2>
                <ol className="relative space-y-4 border-l border-slate-200 pl-4">
                  {shipment.events.map((ev, i) => (
                    <li key={i} className="relative">
                      <span className="absolute -left-[1.3rem] top-1 h-2.5 w-2.5 rounded-full bg-brand-600" />
                      <p className="text-sm font-medium text-brand-900">{ev.status.replace(/_/g, " ")}</p>
                      {ev.note && <p className="text-sm text-slate-600">{ev.note}</p>}
                      {ev.location && <p className="text-xs text-slate-400">{ev.location}</p>}
                      <p className="text-xs text-slate-400">{formatDate(ev.createdAt)}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <p className="text-center text-sm text-slate-500">
              Manage bookings in{" "}
              <Link href="/dashboard/shipments" className="font-medium text-brand-600 hover:underline">My shipments</Link>
            </p>
          </div>
        )}
      </div>
    </>
  );
}
