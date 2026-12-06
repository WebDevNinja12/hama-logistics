"use client";
import { useEffect, useState } from "react";

export default function AdminRidesPage() {
  const [stations, setStations] = useState<Array<{ id: string; name: string; address: string; _count?: { bikes: number } }>>([]);
  const [bikes, setBikes] = useState<Array<{ id: string; code: string; battery: number; isFaulty: boolean; inUse: boolean; station: { name: string } | null }>>([]);
  const [activeRides, setActiveRides] = useState<Array<{ id: string; eBike: { code: string }; user: { firstName: string; lastName: string } }>>([]);
  const [error, setError] = useState("");
  function load() { fetch("/api/admin/ebikes").then((r) => r.json()).then((d) => { if (d.error) setError(d.error); else { setStations(d.stations || []); setBikes(d.bikes || []); setActiveRides(d.activeRides || []); } }).catch(() => setError("Failed")); }
  useEffect(() => { load(); }, []);
  async function forceEnd(rideId: string) {
    const res = await fetch("/api/admin/ebikes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "force_end", rideId }) });
    if (!res.ok) { const d = await res.json(); setError(d.error || "Failed"); return; }
    load();
  }
  return (
    <div>
      <h1 className="section-title mb-6">E-bikes and stations</h1>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <h2 className="mb-2 font-semibold">Active rides</h2>
      <div className="mb-6 space-y-2">{activeRides.map((r) => (<div key={r.id} className="card flex items-center justify-between p-3 text-sm"><span>{r.eBike.code} · {r.user.firstName} {r.user.lastName}</span><button type="button" className="btn-outline btn-sm" onClick={() => forceEnd(r.id)}>Force end</button></div>))}</div>
      <h2 className="mb-2 font-semibold">Stations ({stations.length})</h2>
      <ul className="mb-6 space-y-1 text-sm text-slate-600">{stations.map((s) => <li key={s.id}>{s.name} — {s.address}</li>)}</ul>
      <h2 className="mb-2 font-semibold">Fleet</h2>
      <div className="space-y-2">{bikes.map((b) => (<div key={b.id} className="card p-3 text-sm">{b.code} · {b.battery}% · {b.station?.name || "Unassigned"} · {b.inUse ? "In use" : "Free"}{b.isFaulty ? " · Faulty" : ""}</div>))}</div>
    </div>
  );
}
