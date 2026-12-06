"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PageBanner from "@/components/layout/PageBanner";

type Station = { id: string; name: string; address: string; availableBikes: number; bikes: Array<{ id: string; code: string; battery: number }> };

export default function PublicRidesPage() {
  const router = useRouter();
  const [stations, setStations] = useState<Station[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState("");

  useEffect(() => {
    fetch("/api/rides/stations").then((r) => r.json()).then((d) => setStations(d.stations || [])).catch(() => setError("Could not load stations"));
  }, []);

  async function startRide(opts: { eBikeId?: string; code?: string }) {
    setError(""); setMessage(""); setLoading(true);
    try {
      const res = await fetch("/api/rides", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(opts) });
      const data = await res.json();
      if (res.status === 401) { router.push("/login?next=" + encodeURIComponent("/rides")); return; }
      if (!res.ok) throw new Error(data.error || "Could not start ride");
      setMessage("Ride started on bike " + data.ride.bike.code);
    } catch (err) { setError(err instanceof Error ? err.message : "Failed"); }
    finally { setLoading(false); }
  }

  return (
    <>
      <PageBanner title="E-bike rides" subtitle="Unlock nearby bikes · pay from wallet when you end" breadcrumbs={[{ label: "Services", href: "/services" }, { label: "E-bike rides" }]} />
      <div className="container-app py-10">
        <div className="card mb-8 flex flex-wrap items-end gap-3 p-4">
          <div className="min-w-[200px] flex-1"><label className="label">Bike code</label><input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. HB-VI12" /></div>
          <button type="button" className="btn-primary" disabled={loading || !code.trim()} onClick={() => startRide({ code: code.trim() })}>Unlock</button>
          <Link href="/dashboard/rides" className="btn-outline">My rides</Link>
        </div>
        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
        {message && <p className="mb-4 text-sm text-emerald-700">{message}</p>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{stations.map((s) => (<div key={s.id} className="card p-4"><h2 className="font-semibold">{s.name}</h2><p className="text-sm text-slate-500">{s.address}</p><p className="mt-2 text-xs text-brand-600">{s.availableBikes} bikes</p><ul className="mt-3 space-y-2">{s.bikes.slice(0,4).map((b) => (<li key={b.id} className="flex justify-between text-sm"><span>{b.code} · {b.battery}%</span><button type="button" className="btn-primary btn-sm" disabled={loading} onClick={() => startRide({ eBikeId: b.id })}>Start</button></li>))}</ul></div>))}</div>
      </div>
    </>
  );
}
