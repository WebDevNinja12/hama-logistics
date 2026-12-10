"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira } from "@/lib/utils";

type Vehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number;
  status: string;
  category: string;
  location: string;
  forSale: boolean;
  forRent: boolean;
};

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/vehicles")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setVehicles(d.vehicles || []);
      })
      .catch(() => setError("Could not load vehicles"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Vehicles</h1>
          <p className="text-sm text-slate-500">Sales and rental fleet listings</p>
        </div>
        <Link href="/vehicles" className="btn-outline btn-sm">View public catalogue</Link>
      </div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {loading && <p className="text-sm text-slate-500">Loading...</p>}
      <div className="space-y-2">
        {vehicles.map((v) => (
          <div key={v.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div>
              <p className="font-semibold text-brand-900">{v.make} {v.model} ({v.year})</p>
              <p className="text-slate-600">{v.category} · {v.location} · {v.status}</p>
              <p className="text-xs text-slate-400">{v.forSale ? "For sale" : ""}{v.forSale && v.forRent ? " · " : ""}{v.forRent ? "For rent" : ""}</p>
            </div>
            <p className="font-bold text-brand-800">{formatNaira(Number(v.price))}</p>
          </div>
        ))}
        {!loading && vehicles.length === 0 && !error && (
          <p className="card p-6 text-center text-sm text-slate-500">No vehicles in the catalogue yet. Seed the database or add listings.</p>
        )}
      </div>
    </div>
  );
}
