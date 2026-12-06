"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";

type Ride = { id: string; status: string; startedAt: string; durationMin: number | null; amount: number | null; bike: { code: string } };

export default function DashboardRidesPage() {
  const [rides, setRides] = useState<Ride[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  function load() { fetch("/api/rides").then((r) => r.json()).then((d) => { if (d.error) setError(d.error); else setRides(d.rides || []); }).catch(() => setError("Failed")); }
  useEffect(() => { load(); }, []);
  async function endRide(rideId: string) {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/rides", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rideId }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not end ride");
      load();
    } catch (err) { setError(err instanceof Error ? err.message : "Failed"); }
    finally { setLoading(false); }
  }
  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="section-title">E-bike rides</h1><Link href="/rides" className="btn-primary btn-sm">Find a bike</Link></div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="space-y-3">{rides.map((r) => (<div key={r.id} className="card p-4 flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">Bike {r.bike.code}</p><p className="text-sm">{r.status} · {formatDate(r.startedAt)}</p>{r.amount != null && <p className="text-xs">{formatNaira(r.amount)}</p>}</div>{r.status === "ACTIVE" && <button type="button" className="btn-primary btn-sm" disabled={loading} onClick={() => endRide(r.id)}>End ride</button>}</div>))}</div>
      {rides.length === 0 && !error && <p className="card p-6 text-center text-sm text-slate-500">No rides yet.</p>}
    </div>
  );
}
