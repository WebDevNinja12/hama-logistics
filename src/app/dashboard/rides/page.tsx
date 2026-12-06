"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";

type Station = {
  id: string; name: string; address: string; availableBikes: number;
  bikes: { id: string; code: string; battery: number }[];
};
type Ride = {
  id: string; status: string; startedAt: string; endedAt: string | null;
  durationMin: number | null; amount: number | null;
  bike: { id: string; code: string; battery: number };
};

export default function RidesDashboardPage() {
  const [stations, setStations] = useState<Station[]>([]);
  const [rides, setRides] = useState<Ride[]>([]);
  const [rates, setRates] = useState({ unlockFeeNgn: 100, perMinuteNgn: 50 });
  const [error, setError] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState("");

  async function loadRides() {
    const res = await fetch("/api/rides");
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Could not load rides"); return; }
    setRides(data.rides || []);
    if (data.rates) setRates(data.rates);
    const active = (data.rides || []).find((r: Ride) => r.status === "ACTIVE");
    setActiveId(active?.id || null);
  }
  async function loadStations() {
    const res = await fetch("/api/rides/stations");
    const data = await res.json();
    if (res.ok) setStations(data.stations || []);
  }
  useEffect(() => { loadRides(); loadStations(); }, []);

  async function startRide(payload: { eBikeId?: string; code?: string }) {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/rides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start ride");
      setActiveId(data.ride.id);
      await loadRides();
      await loadStations();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally { setLoading(false); }
  }

  async function endRide() {
    if (!activeId) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/rides", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rideId: activeId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not end ride");
      setActiveId(null);
      await loadRides();
      await loadStations();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally { setLoading(false); }
  }

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">E-bike rides</h1>
          <p className="text-sm text-slate-500">Unlock ₦{rates.unlockFeeNgn} · ₦{rates.perMinuteNgn}/min · wallet</p>
        </div>
        <Link href="/dashboard/wallet" className="btn-outline btn-sm">Top up wallet</Link>
      </div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {activeId && (
        <div className="card mb-6 border-amber-200 bg-amber-50 p-4">
          <p className="font-semibold text-amber-900">Ride in progress</p>
          <button type="button" className="btn-primary mt-3" disabled={loading} onClick={endRide}>
            {loading ? "Ending…" : "End ride & pay from wallet"}
          </button>
        </div>
      )}
      {!activeId && (
        <div className="card mb-6 flex flex-wrap gap-2 p-4">
          <input className="input max-w-xs" placeholder="Bike code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="button" className="btn-primary" disabled={loading || !code.trim()} onClick={() => startRide({ code: code.trim() })}>Start ride</button>
        </div>
      )}
      <h2 className="mb-3 text-sm font-semibold uppercase text-slate-500">Stations</h2>
      <div className="mb-8 grid gap-3 sm:grid-cols-2">
        {stations.map((s) => (
          <div key={s.id} className="card p-4">
            <p className="font-semibold text-brand-900">{s.name}</p>
            <p className="text-xs text-slate-500">{s.address}</p>
            <p className="mt-1 text-sm">{s.availableBikes} bikes</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {s.bikes.slice(0, 4).map((b) => (
                <button key={b.id} type="button" className="btn-outline btn-sm" disabled={loading || !!activeId} onClick={() => startRide({ eBikeId: b.id })}>
                  {b.code} · {b.battery}%
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <h2 className="mb-3 text-sm font-semibold uppercase text-slate-500">History</h2>
      <div className="space-y-2">
        {rides.map((r) => (
          <div key={r.id} className="card flex justify-between gap-2 p-3 text-sm">
            <div>
              <p className="font-medium">Bike {r.bike.code}</p>
              <p className="text-xs text-slate-500">{formatDate(r.startedAt)} · {r.status}</p>
            </div>
            <p className="font-semibold">{r.amount != null ? formatNaira(r.amount) : "—"}</p>
          </div>
        ))}
        {rides.length === 0 && <p className="card p-6 text-center text-slate-500">No rides yet</p>}
      </div>
    </div>
  );
}
