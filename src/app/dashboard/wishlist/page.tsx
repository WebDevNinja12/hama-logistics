"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira } from "@/lib/utils";

type Item = {
  id: string;
  vehicleId: string;
  vehicle: {
    id: string;
    make: string;
    model: string;
    year: number;
    price: number;
    status: string;
    location: string;
    image: string | null;
  };
};

export default function WishlistPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function load() {
    fetch("/api/wishlist")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setItems(d.items || []);
      })
      .catch(() => setError("Could not load wishlist"));
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(vehicleId: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/wishlist?vehicleId=${encodeURIComponent(vehicleId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Remove failed");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Remove failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Wishlist</h1>
          <p className="text-sm text-slate-500">Saved vehicles</p>
        </div>
        <Link href="/vehicles" className="btn-outline btn-sm">
          Browse vehicles
        </Link>
      </div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="space-y-3">
        {items.map((i) => (
          <div key={i.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <Link href={`/vehicles/${i.vehicle.id}`} className="font-semibold text-brand-900 hover:underline">
                {i.vehicle.make} {i.vehicle.model} ({i.vehicle.year})
              </Link>
              <p className="text-sm text-slate-600">
                {i.vehicle.location} · {i.vehicle.status} · {formatNaira(i.vehicle.price)}
              </p>
            </div>
            <button
              type="button"
              className="btn-outline btn-sm text-red-600"
              disabled={busy}
              onClick={() => remove(i.vehicleId)}
            >
              Remove
            </button>
          </div>
        ))}
        {items.length === 0 && !error && (
          <p className="card p-6 text-center text-sm text-slate-500">No saved vehicles yet.</p>
        )}
      </div>
    </div>
  );
}
